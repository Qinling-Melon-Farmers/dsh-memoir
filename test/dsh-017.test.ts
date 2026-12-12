import { setupData, fixtureSession } from './session-sdk-helper.ts'
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { SessionId, SESSION_FORMAT_VERSION, KNOWN_SESSION_EVENT_TYPES } from '@deepseek-ai/dsh-session'
import { ToolCallId, createToolResultMessage } from '@deepseek-ai/dsh-llm'
import { installAutoDistill } from '../lib/autodistill.js'
import { Context } from '@deepseek-ai/cordis'
import { SessionProjectionRegistry } from '@deepseek-ai/dsh-session-projection'
import { registerActivity } from '../lib/activity.js'
import { resolveMemorySource, resolveWorkspace, memoirRecordTool } from '../lib/tools.js'
import { MemoirStore } from '../lib/store.js'
import { RetrievalEngine } from '../lib/retrieval.js'
import { memoirSectionText } from '../lib/index.js'
import { MemorySnapshotManager } from '../lib/snapshot.js'
import { makeExec, makeTempWorkspace } from './helpers.ts'
import { join } from 'node:path'

test('alpha.2 directory changes keep project memory and frozen injection anchored to the original project', async t => {
  if (!KNOWN_SESSION_EVENT_TYPES.has('working-directory/change' as never)) {
    t.skip('requires the official alpha.2 working-directory event contract')
    return
  }
  const root = new Context()
  t.after(() => root.fiber.dispose())
  await setupData(root)
  const original = makeTempWorkspace()
  const other = makeTempWorkspace()
  try {
    const session = await fixtureSession(root, SessionId('memoir-alpha2-project'), [], {
      id: SessionId('memoir-alpha2-project'), version: SESSION_FORMAT_VERSION,
      createdAt: 1, isSeeded: false, cwd: original.cwd,
    })
    const store = new MemoirStore(join(original.cwd, 'memory.json'))
    store.record(original.cwd, { section: 'work', content: 'original project memory' })
    store.record(other.cwd, { section: 'work', content: 'other project memory' })
    const exec = makeExec(original.cwd, session.id)
    Object.assign(exec.agent!, { session })
    const snapshots = new MemorySnapshotManager()
    const before = memoirSectionText(store, exec, snapshots)
    // This public event exists only in the alpha.2 SDK matrix, not our rc.1 type baseline.
    Reflect.apply(session.append, session, ['working-directory/change', { cwd: other.cwd }])
    assert.equal(resolveWorkspace(exec), original.cwd)
    assert.equal(memoirSectionText(store, exec, snapshots), before)
    await memoirRecordTool(store, new RetrievalEngine(store)).execute({ section: 'lessons', content: 'after directory switch' }, exec)
    assert.ok(store.entries(original.cwd).some(entry => entry.content === 'after directory switch'))
    assert.ok(!store.entries(other.cwd).some(entry => entry.content === 'after directory switch'))
  } finally { original.cleanup(); other.cleanup() }
})

test('DSH 0.1.7 Session V4 retains tool provenance, distillation and frozen memory injection', async () => {
  const ws = makeTempWorkspace()
  const root = new Context()
  await setupData(root)
  const registry = new SessionProjectionRegistry(root)
  const handle = await registerActivity(registry)
  try {
    const session = await fixtureSession(root, SessionId('memoir-017'), [], {
      id: SessionId('memoir-017'), version: SESSION_FORMAT_VERSION,
      createdAt: 1, isSeeded: false, cwd: ws.cwd,
    })
    assert.equal(session.header.version, 4)
    session.append('tool/call', { turn: 1, step: 1, callId: ToolCallId('call-test-1'), name: 'read', arguments: '{}' })
    const activity = () => handle.stateOf(session)
    const hooks = { activity, written: () => {} }
    assert.equal(activity().toolCalls, 1)
    const exec = makeExec(ws.cwd, session.id, 1)
    Object.assign(exec.agent!, { session })
    assert.deepEqual(resolveMemorySource(exec, hooks), { sessionId: session.id, turnId: 1 })
    let steered = 0
    const dispose = installAutoDistill({ on: (_name, listener) => {
      listener({ agent: { id: session.id, session, followup: () => { steered++ } }, turn: 1, signal: new AbortController().signal })
      return () => {}
    } }, { enabled: () => true, activity })
    assert.equal(steered, 1)
    dispose()
    const store = new MemoirStore(join(ws.cwd, 'memory.json'))
    const snapshots = new MemorySnapshotManager()
    const before = memoirSectionText(store, exec, snapshots)
    session.append('tool/call', { turn: 2, step: 1, callId: ToolCallId('call-test-2'), name: 'memoir_record', arguments: '{}' })
    const recordExec = makeExec(ws.cwd, session.id, 2)
    Object.assign(recordExec.agent!, { session })
    const tool = memoirRecordTool(store, new RetrievalEngine(store), 'zh', hooks)
    const args = { section: 'lessons' as const, content: 'V4 compatibility verified' }
    const value = await tool.execute(args, recordExec)
    session.append('tool/result', { turn: 2, step: 1,
      message: createToolResultMessage({ callId: ToolCallId('call-test-2'), content: [], isError: false }),
      meta: tool.output.presentationMeta!(args, value as Parameters<NonNullable<typeof tool.output.presentationMeta>>[1]),
    }, { surfaceOp: 'append' })
    assert.equal(store.entries(ws.cwd)[0]?.source?.turnId, 2)
    assert.equal(activity().recorded, true)
    assert.equal(memoirSectionText(store, exec, snapshots), before)
    assert.match(memoirSectionText(store, { agent: { id: 'next-session', session: { header: { cwd: ws.cwd } } } }, snapshots), /V4 compatibility verified/)
  } finally { await handle.dispose(); ws.cleanup() }
})
