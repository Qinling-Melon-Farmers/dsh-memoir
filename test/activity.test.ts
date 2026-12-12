import { setupData, fixtureSession, split } from './session-sdk-helper.ts'
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { Context } from '@deepseek-ai/cordis'
import { SessionProjectionRegistry } from '@deepseek-ai/dsh-session-projection'
import { SessionId, SESSION_FORMAT_VERSION, SessionLogOffset, SessionSeq } from '@deepseek-ai/dsh-session'
import type { SessionEvent } from '@deepseek-ai/dsh-session'
import { ToolCallId, createUserMessage, createToolResultMessage } from '@deepseek-ai/dsh-llm'
import { ACTIVITY_KEY, activityProjection, registerActivity, emptyActivity, CALL_LIMIT, writeReceiptMeta } from '../lib/activity.js'
import { installAutoDistill, DistillDiagnostics } from '../lib/autodistill.js'
import { memoirRecordTool, memoirUpdateTool, resolveMemorySource } from '../lib/tools.js'
import { MemoirStore } from '../lib/store.js'
import { RetrievalEngine } from '../lib/retrieval.js'
import { makeExec, makeTempWorkspace } from './helpers.ts'
import { join } from 'node:path'

function userEvent(data: ReturnType<typeof createUserMessage>): SessionEvent {
  return { type: 'user/message', data, surfaceOp: 'append', seq: SessionSeq(0), time: 1 } as SessionEvent
}

test('activity projection replays late registration, checkpoints and remounts without retaining content', async () => {
  const root = new Context()
  await setupData(root)
  const session = await fixtureSession(root, SessionId('late'), [], { id: SessionId('late'), version: SESSION_FORMAT_VERSION, createdAt: 1, isSeeded: false })
  session.append('tool/call', { turn: 8, step: 1, callId: ToolCallId('root'), name: 'run_code', arguments: 'sensitive arguments' })
  const registry = new SessionProjectionRegistry(root)
  const handle = await registerActivity(registry)
  try {
    assert.equal(handle.stateOf(session).toolCalls, 1)
    session.append('tool/call', { turn: 8, step: 2, callId: ToolCallId('write'), name: 'memoir_record', arguments: '{}' })
    const legacy = registry as any
    const checkpoint = split ? handle.stateOf(session) : legacy.checkpoint(session)
    assert.ok(!JSON.stringify(checkpoint).includes('sensitive'))
    const receipt = session.append('tool/result', { turn: 8, step: 2,
      message: createToolResultMessage({ callId: ToolCallId('write'), content: [], isError: false }), meta: writeReceiptMeta(true) }, { surfaceOp: 'append' })
    assert.equal(handle.stateOf(session).recorded, true)
    // Full replay and cold checkpoint replay have identical state.
    if (split) {
      const replay = await fixtureSession(root, session.id, session.snapshotEvents(), session.header)
      assert.deepEqual(handle.stateOf(replay), handle.stateOf(session))
    } else {
      const restored = legacy.restore(checkpoint, [receipt], SessionLogOffset(Number(receipt.seq)), session.header, SessionLogOffset(0))
      assert.equal((restored.checkpoint[ACTIVITY_KEY]?.val as { recorded: boolean }).recorded, true)
      const frozen = legacy.checkpoint(session)
      const legacyCheckpoint = { [ACTIVITY_KEY]: { ...frozen[ACTIVITY_KEY]!, ver: 2 } }
      assert.equal(legacy.restoreFloor(legacyCheckpoint), 0, 'old projection checkpoints force full replay')
      const upgraded = legacy.restore(legacyCheckpoint, session.snapshotEvents(), SessionLogOffset(0), session.header, SessionLogOffset(0))
      assert.deepEqual(upgraded.checkpoint[ACTIVITY_KEY]?.val, frozen[ACTIVITY_KEY]?.val)
      assert.deepEqual(handle.stateOf(session), frozen[ACTIVITY_KEY]?.val)
    }
    await handle.dispose()
    assert.equal(registry.stateOf(session, ACTIVITY_KEY), undefined)
    const remount = await registerActivity(registry)
    assert.equal(remount.stateOf(session).recorded, true)
    await remount.dispose()
  } finally { await handle.dispose() }
})

test('write receipts must match memoir calls and represent a real commit', () => {
  let state = activityProjection.apply(emptyActivity(), { type: 'tool/call', data: {
    turn: 1, step: 1, callId: ToolCallId('write'), name: 'memoir_record', arguments: '{}',
  } } as SessionEvent)
  for (const [callId, meta, isError] of [
    ['write', undefined, false], ['write', writeReceiptMeta(false), false],
    ['unrelated', writeReceiptMeta(true), false], ['write', writeReceiptMeta(true), true],
    ['write', { memoir: { version: 2, persisted: true } }, false],
  ] as const) {
    const next = activityProjection.apply(state, { type: 'tool/result', data: {
      turn: 1, step: 1, message: createToolResultMessage({ callId: ToolCallId(callId), content: [], isError }), ...(meta ? { meta } : {}),
    } } as SessionEvent)
    assert.equal(next.recorded, false)
  }
  state = activityProjection.apply(state, { type: 'tool/result', seq: SessionSeq(2), time: 1, surfaceOp: 'append', data: { turn: 1, step: 1,
    message: createToolResultMessage({ callId: ToolCallId('write'), content: [], isError: false }), meta: writeReceiptMeta(true),
  } } as SessionEvent)
  assert.equal(state.recorded, true)
})

test('projection bounds current-turn IDs, resets on the next turn, and remembers accepted reminders', () => {
  let state = emptyActivity()
  for (let i = 0; i < CALL_LIMIT + 20; i++) state = activityProjection.apply(state, {
    type: 'tool/call', data: { turn: 1, step: 1, callId: ToolCallId(`c-${i}`), name: 'read', arguments: '{}' },
  } as SessionEvent)
  assert.equal(state.calls.length, CALL_LIMIT)
  assert.equal(state.toolCalls, CALL_LIMIT + 20)
  state = activityProjection.apply(state, { type: 'agent/inbox/spliced', seq: SessionSeq(5000), time: 1, data: {
    target: 'next-step', start: 0, inserted: [createUserMessage({ content: [{ type: 'text', text: 'distill' }], source: { kind: 'dsh-memoir' } })],
  } } as SessionEvent)
  assert.equal(state.reminded, true)
  let listener: Parameters<Parameters<typeof installAutoDistill>[0]['on']>[1] | undefined
  const diagnostics = new DistillDiagnostics()
  const dispose = installAutoDistill({ on: (_name, fn) => { listener = fn; return () => {} } }, { enabled: () => true, activity: () => state, diagnostics })
  listener!({ agent: { id: 'restored', session: { header: {} }, followup: () => { assert.fail('restored turn must not followup twice') } }, turn: 1, signal: new AbortController().signal })
  assert.equal(diagnostics.snapshot().counts.duplicate, 1)
  dispose()
  state = activityProjection.apply(state, { type: 'turn/start', data: { turn: 2 } } as SessionEvent)
  assert.deepEqual(state, { ...emptyActivity(), turn: 2 })
})

test('only committed writes confirm activity: unresolved similarity, errors, cancellation, update and nested provenance', async () => {
  const ws = makeTempWorkspace()
  try {
    const store = new MemoirStore(join(ws.cwd, 'memories.json'))
    let state = { ...emptyActivity(), turn: 7, calls: ['root'], toolCalls: 1 }
    let writes = 0
    const hooks = { activity: () => state, written: () => { writes++; state = { ...state, recorded: true } } }
    const exec = makeExec(ws.cwd, 'source', 7)
    Object.assign(exec, { callId: 'nested', rootCallId: 'root', signal: new AbortController().signal })
    assert.deepEqual(resolveMemorySource(exec, hooks), { sessionId: 'source', turnId: 7 })
    const record = memoirRecordTool(store, new RetrievalEngine(store), 'en', hooks)
    const payload = { section: 'actions' as const, title: 'Release protocol', content: 'Always run tests before publishing a package.' }
    const first = await record.execute(payload, exec) as { id: string }
    assert.equal(writes, 1)
    assert.equal(state.recorded, true)
    state = { ...state, recorded: false }
    const unresolved = await record.execute(payload, exec) as { action: string }
    assert.equal(unresolved.action, 'needs-resolution')
    assert.equal(writes, 1)
    assert.equal(state.recorded, false)
    const update = memoirUpdateTool(store, 'en', hooks)
    await assert.rejects(update.execute({ id: 'missing', importance: 4 }, exec))
    assert.equal(writes, 1)
    await update.execute({ id: first.id, importance: 4 }, exec)
    assert.equal(writes, 2)
    Object.assign(exec, { signal: AbortSignal.abort() })
    await assert.rejects(record.execute({ ...payload, resolution: 'force-record' }, exec))
    await assert.rejects(update.execute({ id: first.id, importance: 5 }, exec))
    assert.equal(writes, 2)
    assert.equal(store.entries(ws.cwd).length, 1)
    assert.equal(store.entries(ws.cwd)[0]?.importance, 4)
  } finally { ws.cleanup() }
})

test('JSON commit is reported even if the subsequent Markdown projection fails', async () => {
  const ws = makeTempWorkspace()
  try {
    const store = new MemoirStore(join(ws.cwd, 'partial.json'))
    store.writeProjectFile = () => { throw new Error('Markdown path not writable') }
    let persisted = 0
    const hooks = { activity: () => undefined, written: () => { persisted++ } }
    const tool = memoirRecordTool(store, new RetrievalEngine(store), 'en', hooks)
    await assert.rejects(tool.execute({ section: 'lessons', content: 'JSON survives a projection failure' }, makeExec(ws.cwd)), /not writable/)
    assert.equal(persisted, 1)
    assert.equal(new MemoirStore(store.path).entries(ws.cwd).length, 1)
  } finally { ws.cleanup() }
})

test('follow-up identity and work provenance replay across queued user turns, then reset', () => {
  let state = { ...emptyActivity(), turn: 7, toolCalls: 1, calls: ['work'] }
  const reminder = createUserMessage({ content: [{ type: 'text', text: 'private reminder text' }], source: { kind: 'dsh-memoir', originTurn: 7 } })
  state = activityProjection.apply(state, { type: 'agent/inbox/spliced', seq: SessionSeq(1), time: 1, data: { target: 'next-turn', start: 1, inserted: [reminder] } } as SessionEvent)
  assert.equal(state.reminded, true)
  assert.equal(state.distilling, false, 'queuing a reminder does not reclassify the current task')
  state = activityProjection.apply(state, { type: 'turn/start', data: { turn: 8 } } as SessionEvent)
  assert.equal(state.reminded, false, 'an already-queued user task remains a task')
  state = activityProjection.apply(state, { type: 'turn/start', data: { turn: 9 } } as SessionEvent)
  state = activityProjection.apply(state, userEvent(reminder))
  assert.equal(state.distilling, true)
  assert.equal(state.originTurn, 7)
  assert.ok(!JSON.stringify(state).includes('private'))
  const exec = makeExec('fixture', 'origin', 9)
  state = { ...state, calls: ['call-test-9'], toolCalls: 1 }
  assert.deepEqual(resolveMemorySource(exec, { activity: () => state }), { sessionId: 'origin', turnId: 7 })
  assert.deepEqual(resolveMemorySource(makeExec('fixture', 'origin', 10), { activity: () => state }), { sessionId: 'origin' })
  state = activityProjection.apply(state, { type: 'dsh-memoir/written', data: { turn: 9, callId: 'call-test-9' } } as SessionEvent)
  assert.equal(state.recorded, true)
  state = activityProjection.apply(state, { type: 'turn/start', data: { turn: 10 } } as SessionEvent)
  assert.deepEqual(state, { ...emptyActivity(), turn: 10 })
})

test('legacy and malformed origin markers never invent a source turn', () => {
  for (const originTurn of [undefined, -1, 0, 1.5, 4, 99]) {
    const state = activityProjection.apply({ ...emptyActivity(), turn: 4 }, userEvent(
      createUserMessage({ content: [], source: { kind: 'dsh-memoir', ...(originTurn === undefined ? {} : { originTurn }) } }),
    ))
    assert.equal(state.distilling, true, 'even a legacy/invalid marker suppresses recursion')
    assert.equal(state.originTurn, null)
  }
})
