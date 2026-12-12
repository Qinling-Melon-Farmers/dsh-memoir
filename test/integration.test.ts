/**
 * Integration tests: the full host apply() against a mock cordis context —
 * tools register, routes register, the auto-distill listener mounts, the
 * prompt section provider injects the project memory, and the
 * enabled/announceToAgent/autoDistill switches behave.
 */

import { test } from 'node:test'
import assert from 'node:assert/strict'
import { rmSync, mkdirSync } from 'node:fs'
import { join } from 'node:path'
import type { Context } from '@deepseek-ai/cordis'
import { apply, MEMOIR_GUIDANCE, memoirSectionText } from '../lib/index.js'
import type { Config } from '../lib/index.js'
import { MemoirStore, PROJECT_FILE } from '../lib/store.js'
import { MemorySnapshotManager, sessionKeyOf } from '../lib/snapshot.js'
import { callRoute, makeExec, makeTempStorePath, makeTempWorkspace } from './helpers.ts'
import { emptyActivity } from '../lib/activity.js'
import { turnActivity } from '../lib/autodistill.js'

interface ListenerRecord {
  name: string
  listener: (payload: unknown, ...args: unknown[]) => void
}

/** Build a recording mock cordis context. */
function makeCtx() {
  let observedTurn = 0
  const ctx = {
    registeredTools: [] as Array<{ name: string; description: string; execute: (args: any, exec: any) => Promise<any> }>,
    registeredRoutes: [] as Array<{ kind: string; path: string; handler: (req: any, res: any) => Promise<void> | void }>,
    listeners: [] as ListenerRecord[],
    sections: [] as Array<{ name: string; order: number; text: ((context: unknown) => string) | string }>,
    sessionProjections: {
      register: () => () => {},
      stateOf: (session: { events?: Parameters<typeof turnActivity>[0] }) => ({
        ...emptyActivity(), turn: observedTurn, ...turnActivity(session.events ?? [], observedTurn),
      }),
    },
    tools: {
      register: (def: { name: string; description: string }) => {
        ctx.registeredTools.push(def as never)
        return () => {}
      },
    },
    webServer: {
      register: (route: { kind: string; path: string; handler: (req: any, res: any) => Promise<void> | void }) => {
        ctx.registeredRoutes.push(route)
        return () => {}
      },
    },
    systemPrompt: {
      section: (section: { name: string; order: number; text: ((context: unknown) => string) | string }) => {
        ctx.sections.push(section)
        return () => {}
      },
    },
    on: (name: string, listener: (payload: unknown, ...args: unknown[]) => void) => {
      ctx.listeners.push({ name, listener: name === 'agent/turn-stopping' ? (payload) => {
        observedTurn = (payload as { turn: number }).turn
        listener(payload)
      } : listener })
      // Keep turn tests independent of incidental registration order.
      ctx.listeners.sort((a, b) => Number(a.name === 'tools/result') - Number(b.name === 'tools/result'))
      return () => {}
    },
    effect(fn: () => (() => void) | void): () => void {
      const dispose = fn()
      return typeof dispose === 'function' ? dispose : () => {}
    },
  }
  return ctx
}

/** Keep full apply() tests isolated from the developer's real ~/.dsh files. */
async function applyTest(ctx: ReturnType<typeof makeCtx>, config: Config = {}): Promise<void> {
  await apply(ctx as unknown as Context, {
    ...config,
    storePath: makeTempStorePath(),
    settingsPath: makeTempStorePath(),
  })
}

test('apply mounts lifecycle tools, one prefix route, one prompt section, and the auto-distill listener', async () => {
  const ctx = makeCtx()
  await applyTest(ctx, { enabled: true, announceToAgent: true, autoDistill: true })
  assert.deepEqual(ctx.registeredTools.map((t) => t.name), ['memoir_record', 'memoir_update', 'memoir_read'])
  assert.equal(ctx.registeredRoutes.length, 1)
  assert.equal(ctx.registeredRoutes[0]?.path, '/api/dsh-memoir')
  assert.equal(ctx.sections.length, 1)
  assert.equal(ctx.sections[0]?.name, 'plugin:dsh-memoir')
  assert.equal(ctx.sections[0]?.order, 150)
  assert.equal(typeof ctx.sections[0]?.text, 'function')
  assert.deepEqual(ctx.listeners.map((l) => l.name), ['agent/turn-stopping', 'agent/disposed', 'tools/result'])
})

test('apply waits for projection readiness and uses its handle instead of deprecated registry reads', async () => {
  const ctx = makeCtx()
  let ready!: (handle: { stateOf(): ReturnType<typeof emptyActivity>; dispose(): void }) => void
  Object.assign(ctx.sessionProjections, {
    register: () => new Promise(resolve => { ready = resolve }),
    stateOf: () => assert.fail('modern hosts must use the ready handle'),
  })
  const activation = applyTest(ctx)
  assert.equal(ctx.registeredTools.length + ctx.sections.length + ctx.listeners.length, 0)
  ready({ stateOf: emptyActivity, dispose() {} })
  await activation
  assert.equal(ctx.registeredTools.length, 3)
  ctx.listeners.find(item => item.name === 'agent/turn-stopping')!.listener({
    agent: { id: 'ready', session: { header: {} }, followup: () => assert.fail('empty turn') },
    turn: 0, signal: new AbortController().signal,
  })
})

test('failed projection registration does not publish partial plugin surfaces', async () => {
  const ctx = makeCtx()
  Object.assign(ctx.sessionProjections, { register: () => Promise.reject(new Error('projection unavailable')) })
  await assert.rejects(applyTest(ctx), /projection unavailable/)
  assert.equal(ctx.registeredTools.length + ctx.registeredRoutes.length + ctx.sections.length + ctx.listeners.length, 0)
})

test('wrap-up writes link to the work turn without appending foreign session events', async () => {
  const ws = makeTempWorkspace()
  try {
    const ctx = makeCtx()
    const state = { ...emptyActivity(), turn: 2, originTurn: 1, distilling: true, reminded: true, toolCalls: 1, worked: true, calls: ['call-test-2'] }
    ctx.sessionProjections.stateOf = () => state
    const storePath = ws.cwd + '/memory.json'
    await apply(ctx as unknown as Context, { storePath, settingsPath: ws.cwd + '/settings.json' })
    const receipts: unknown[] = []
    const exec = makeExec(ws.cwd, 'origin-session', 2)
    Object.assign(exec.agent!.session, { append: (type: string, data: unknown) => { receipts.push({ type, data }) } })
    const record = ctx.registeredTools.find(tool => tool.name === 'memoir_record')!
    await record.execute({ section: 'work', title: 'Verified work', content: 'Preserve the original work source.' }, exec)
    const entry = new MemoirStore(storePath).entries(ws.cwd)[0]!
    assert.deepEqual(entry.source, { sessionId: 'origin-session', turnId: 1 })
    assert.deepEqual(receipts, [], 'the host persists the ordinary tool result, not a plugin event')
  } finally { ws.cleanup() }
})

test('apply with enabled=false mounts nothing', async () => {
  const ctx = makeCtx()
  await applyTest(ctx, { enabled: false })
  assert.equal(ctx.registeredTools.length, 0)
  assert.equal(ctx.registeredRoutes.length, 0)
  assert.equal(ctx.sections.length, 0)
  assert.equal(ctx.listeners.length, 0)
})

for (const mode of ['direct', 'nested', 'markdown-failure'] as const) {
  test(`live commit suppresses duplicate distillation without foreign events: ${mode}`, async () => {
    const ws = makeTempWorkspace()
    try {
      const ctx = makeCtx()
      let state = { ...emptyActivity(), turn: 1, calls: ['call-test-1'], toolCalls: 1 }
      ctx.sessionProjections.stateOf = () => ({ ...state, worked: true })
      const storePath = join(ws.cwd, 'memory.json')
      await apply(ctx as unknown as Context, { storePath, settingsPath: join(ws.cwd, 'settings.json') })
      const exec = makeExec(ws.cwd, `live-${mode}`, 1)
      Object.assign(exec.agent!.session, { append: () => assert.fail('plugin must never append an event') })
      if (mode === 'nested') Object.assign(exec, { callId: 'nested-call', rootCallId: 'call-test-1' })
      if (mode === 'markdown-failure') mkdirSync(join(ws.cwd, PROJECT_FILE))
      const result = ctx.registeredTools.find(tool => tool.name === 'memoir_record')!.execute({ section: 'work', content: 'Committed JSON data' }, exec)
      if (mode === 'markdown-failure') await assert.rejects(result)
      else await result
      assert.equal(new MemoirStore(storePath).entries(ws.cwd).length, 1)
      let reminders = 0
      const agent = { id: `live-${mode}`, session: exec.agent!.session, followup: () => { reminders++ } }
      const stop = ctx.listeners.find(item => item.name === 'agent/turn-stopping')!.listener
      stop({ agent, turn: 1, signal: new AbortController().signal })
      assert.equal(reminders, 0, 'actual commit suppresses another reminder in the same live turn')
      state = { ...emptyActivity(), turn: 2, calls: ['work-2'], toolCalls: 1 }
      stop({ agent, turn: 2, signal: new AbortController().signal })
      assert.equal(reminders, 1, 'live receipt must not leak into the next turn')
    } finally { ws.cleanup() }
  })
}

test('final write diagnostics distinguish failures, cancellation and unresolved similarity without duplicate counting', async () => {
  const ctx = makeCtx()
  await applyTest(ctx)
  const observe = ctx.listeners.find(item => item.name === 'tools/result')!.listener
  const failed = { name: 'memoir_record', token: Symbol('failure') }
  const error = { isError: true, error: { info: { code: 'IO_ERROR' } } }
  observe(failed, error)
  observe(failed, error)
  observe({ name: 'memoir_update', token: Symbol('cancel') }, { isError: true, error: { info: { code: 'ABORTED_BEFORE_DISPATCH' } } })
  observe({ name: 'memoir_record', token: Symbol('similar') }, { isError: false, value: { action: 'needs-resolution' } })
  observe({ name: 'read', token: Symbol('unrelated') }, error)
  const result = await callRoute(ctx.registeredRoutes[0]!.handler, { url: '/api/dsh-memoir/diagnostics' })
  const writes = (result.envelope.value as { autoDistill: { writes: Record<string, number> } }).autoDistill.writes
  assert.deepEqual(writes, { persisted: 0, afterReminder: 0, failed: 1, canceled: 1, needsResolution: 1, receiptFailed: 0 })
})

test('apply with announceToAgent=false keeps workspace tracking but emits no prompt content', async () => {
  const ctx = makeCtx()
  await applyTest(ctx, { enabled: true, announceToAgent: false, autoDistill: true })
  assert.equal(ctx.registeredTools.length, 3)
  assert.equal(ctx.registeredRoutes.length, 1)
  assert.equal(ctx.sections.length, 1)
  const provider = ctx.sections[0]?.text
  assert.equal(typeof provider, 'function')
  assert.equal((provider as (context: unknown) => string)({ agent: { session: { header: { cwd: 'C:\\workspace' } } } }), '')
  assert.equal(ctx.listeners.length, 3)
})

test('apply with autoDistill=false keeps an inert listener for live Web enablement', async () => {
  const ctx = makeCtx()
  await applyTest(ctx, { enabled: true, announceToAgent: true, autoDistill: false })
  assert.equal(ctx.registeredTools.length, 3)
  assert.equal(ctx.registeredRoutes.length, 1)
  assert.equal(ctx.sections.length, 1)
  assert.equal(ctx.listeners.length, 3)
  const messages: unknown[] = []
  ctx.listeners[0]?.listener({
    agent: { id: 'disabled', session: { header: {}, events: [{ type: 'tool/call', data: { turn: 1, name: 'read' } }] }, followup: (message: unknown) => messages.push(message) },
    turn: 1,
    signal: new AbortController().signal,
  })
  assert.equal(messages.length, 0)
})

test('defaults: enabled and autoDistill are on when config is absent', async () => {
  const ctx = makeCtx()
  await applyTest(ctx)
  assert.equal(ctx.registeredTools.length, 3)
  assert.equal(ctx.sections.length, 1)
  assert.equal(ctx.listeners.length, 3)
})

test('agent language switches tools, prompt guidance, and auto-distill live', async () => {
  const ctx = makeCtx()
  await applyTest(ctx, { language: 'zh' })
  assert.match(ctx.registeredTools[0]!.description, /记忆/)

  const updated = await callRoute(ctx.registeredRoutes[0]!.handler, {
    method: 'PUT',
    url: '/api/dsh-memoir/settings',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify({ language: 'en' }),
  })
  assert.equal(updated.status, 200)
  assert.equal(ctx.registeredTools.length, 6, 'the three tool schemas are registered again in the new language')
  assert.match(ctx.registeredTools[3]!.description, /Persist one project-memory entry/)
  assert.doesNotMatch(ctx.registeredTools[3]!.description, /[\u3400-\u9fff]/u)

  const provider = ctx.sections[0]!.text as (context: unknown) => string
  assert.match(provider({}), /persistent project memory/i)
  assert.doesNotMatch(provider({}), /[\u3400-\u9fff]/u)

  const messages: Array<{ content?: Array<{ text?: string }> }> = []
  ctx.listeners[0]!.listener({
    agent: {
      id: 'english-agent',
      session: { header: {}, events: [{ type: 'tool/call', data: { turn: 1, name: 'read' } }] },
      followup: (message: { content?: Array<{ text?: string }> }) => messages.push(message),
    },
    turn: 1,
    signal: new AbortController().signal,
  })
  assert.match(messages[0]!.content![0]!.text!, /automatic wrap-up/i)
  assert.doesNotMatch(messages[0]!.content![0]!.text!, /[\u3400-\u9fff]/u)
})

test('apply forwards auto-distill frequency config to the turn-end listener', async () => {
  const ctx = makeCtx()
  await applyTest(ctx, {
    enabled: true,
    announceToAgent: false,
    autoDistill: true,
    autoDistillEvery: 2,
    autoDistillCooldownMin: 0,
    autoDistillMinTools: 2,
  })
  const listener = ctx.listeners[0]?.listener
  assert.ok(listener)
  const messages: unknown[] = []
  const events = [
    { type: 'tool/call', data: { turn: 1, name: 'read' } },
    { type: 'tool/call', data: { turn: 2, name: 'read' } },
    { type: 'tool/call', data: { turn: 2, name: 'write' } },
  ]
  const agent = {
    id: 'configured-agent',
    session: { header: {}, events },
    followup: (message: unknown) => { messages.push(message) },
  }
  const signal = new AbortController().signal

  listener({ agent, turn: 1, signal })
  assert.equal(messages.length, 0)
  listener({ agent, turn: 2, signal })
  assert.equal(messages.length, 1)
})

test('Web settings update the mounted auto-distill lifecycle without a restart', async () => {
  const ctx = makeCtx()
  const storePath = makeTempStorePath()
  const settingsPath = makeTempStorePath()
  try {
    await apply(ctx as unknown as Context, {
      enabled: true,
      announceToAgent: false,
      autoDistill: true,
      autoDistillEvery: 3,
      autoDistillMinTools: 1,
      storePath,
      settingsPath,
    })
    const listener = ctx.listeners[0]?.listener
    const route = ctx.registeredRoutes[0]
    assert.ok(listener)
    assert.ok(route)
    const messages: unknown[] = []
    const agent = {
      id: 'live-settings-agent',
      session: { header: {}, events: [
        { type: 'tool/call', data: { turn: 1, name: 'read' } },
        { type: 'tool/call', data: { turn: 2, name: 'read' } },
      ] },
      followup: (message: unknown) => messages.push(message),
    }
    const signal = new AbortController().signal
    listener({ agent, turn: 1, signal })
    assert.equal(messages.length, 0)

    const updated = await callRoute(route.handler, {
      method: 'PUT',
      url: '/api/dsh-memoir/settings',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({
        announceToAgent: true,
        autoDistill: true,
        autoDistillEvery: 1,
        autoDistillCooldownMin: 0,
        autoDistillMinTools: 1,
        hotMemoryTokens: 500,
        hotMemoryMaxTokens: 700,
        readDefaultLimit: 4,
        readMaxLimit: 12,
        sessionSnapshotMax: 32,
        queryCacheSize: 16,
      }),
    })
    assert.equal(updated.status, 200)
    listener({ agent, turn: 2, signal })
    assert.equal(messages.length, 1)

    const diagnostics = await callRoute(route.handler, { url: '/api/dsh-memoir/diagnostics' })
    const liveConfig = (diagnostics.envelope.value as { config: { autoDistillEvery: number; hotMemoryTokens: number; sessionSnapshotMax: number; queryCacheSize: number } }).config
    assert.equal(liveConfig.autoDistillEvery, 1)
    assert.equal(liveConfig.hotMemoryTokens, 500)
    assert.equal(liveConfig.sessionSnapshotMax, 32)
    assert.equal(liveConfig.queryCacheSize, 16)
    assert.equal((diagnostics.envelope.value as { snapshotMax: number }).snapshotMax, 32)
    assert.equal((diagnostics.envelope.value as { retrieval: { cache: { capacity: number } } }).retrieval.cache.capacity, 16)
  } finally {
    rmSync(storePath, { force: true })
    rmSync(settingsPath, { force: true })
  }
})

test('auto-distill config clamps invalid values in diagnostics', async () => {
  const ctx = makeCtx()
  await applyTest(ctx, {
    autoDistillEvery: 0,
    autoDistillCooldownMin: -5,
    autoDistillMinTools: 0,
  })
  const route = ctx.registeredRoutes[0]
  assert.ok(route)
  const { status, envelope } = await callRoute(route.handler, { url: '/api/dsh-memoir/diagnostics' })
  assert.equal(status, 200)
  const config = (envelope.value as { config: Record<string, number> }).config
  assert.equal(config.autoDistillEvery, 1)
  assert.equal(config.autoDistillCooldownMin, 0)
  assert.equal(config.autoDistillMinTools, 1)
})

test('prompt section provider: guidance only without agent cwd', async () => {
  const store = new MemoirStore(makeTempStorePath())
  assert.equal(memoirSectionText(store, {}), MEMOIR_GUIDANCE)
  assert.equal(memoirSectionText(store, { agent: { session: { header: {} } } }), MEMOIR_GUIDANCE)
})

test('prompt section provider injects bounded project memory', async () => {
  const ws = makeTempWorkspace()
  try {
    const store = new MemoirStore(makeTempStorePath())
    store.record(ws.cwd, { section: 'lessons', title: '要点', content: '契约先行' })
    const rendered = memoirSectionText(store, { agent: { session: { header: { cwd: ws.cwd } } } })
    assert.ok(rendered.startsWith(MEMOIR_GUIDANCE))
    assert.ok(rendered.includes('项目持久记忆（自动注入）'))
    assert.ok(rendered.includes('契约先行'))
  } finally {
    ws.cleanup()
  }
})

test('prompt section provider stays guidance-only for empty projects', async () => {
  const store = new MemoirStore(makeTempStorePath())
  const rendered = memoirSectionText(store, { agent: { session: { header: { cwd: 'C:\\fresh' } } } })
  assert.equal(rendered, MEMOIR_GUIDANCE)
})

test('record through a tool and read through the panel route agree', async () => {
  const ws = makeTempWorkspace()
  try {
    const ctx = makeCtx()
    await applyTest(ctx, { enabled: true, announceToAgent: true })
    const record = ctx.registeredTools.find((t) => t.name === 'memoir_record')
    assert.ok(record)
    const value = await record.execute({ section: 'lessons', content: '端到端一致' } as never, makeExec(ws.cwd))
    assert.ok((value as { id: string }).id.length > 0)

    const route = ctx.registeredRoutes[0]
    assert.ok(route)
    const { status, envelope } = await callRoute(route.handler, {
      url: '/api/dsh-memoir/project?path=' + encodeURIComponent(ws.cwd),
    })
    assert.equal(status, 200)
    const project = (envelope.value as { project: { entries: Array<{ content: string }> } }).project
    assert.equal(project.entries.length, 1)
    assert.equal(project.entries[0]?.content, '端到端一致')
  } finally {
    ws.cleanup()
  }
})

test('prompt stability: same session keeps its frozen snapshot, new session sees new memory', async () => {
  const ws = makeTempWorkspace()
  try {
    const store = new MemoirStore(makeTempStorePath())
    store.record(ws.cwd, { section: 'lessons', title: '要点', content: '契约先行' })
    const manager = new MemorySnapshotManager()
    const ctxA = { agent: { id: 'a1', session: { id: 'sess-A', header: { cwd: ws.cwd } } } }
    const first = memoirSectionText(store, ctxA, manager)
    assert.ok(first.startsWith(MEMOIR_GUIDANCE))
    assert.ok(first.includes('契约先行'))
    const keyA = sessionKeyOf(ctxA)
    assert.ok(keyA)
    const hashA = manager.peek(keyA)?.hash

    // The session records new memory — its prompt must NOT change.
    store.record(ws.cwd, { section: 'actions', content: '新增行动' })
    const second = memoirSectionText(store, ctxA, manager)
    assert.equal(second, first, 'same session: prompt prefix frozen')
    assert.equal(manager.peek(keyA)?.hash, hashA, 'snapshot hash stable')
    assert.ok(!second.includes('新增行动'), 'current session does not re-consume its own memory')

    // A NEW session rebuilds and inherits the new memory.
    const ctxB = { agent: { id: 'a2', session: { id: 'sess-B', header: { cwd: ws.cwd } } } }
    const third = memoirSectionText(store, ctxB, manager)
    assert.notEqual(third, first)
    assert.ok(third.includes('新增行动'), 'new session sees the new memory')
    assert.ok(third.includes('契约先行'))
  } finally {
    ws.cleanup()
  }
})

test('no snapshot manager: every assembly builds fresh (compat)', async () => {
  const ws = makeTempWorkspace()
  try {
    const store = new MemoirStore(makeTempStorePath())
    store.record(ws.cwd, { section: 'work', content: '第一条' })
    const ctx = { agent: { session: { id: 'sess-X', header: { cwd: ws.cwd } } } }
    const a = memoirSectionText(store, ctx)
    store.record(ws.cwd, { section: 'work', content: '第二条' })
    const b = memoirSectionText(store, ctx)
    assert.ok(b.includes('第二条'), 'without a manager the latest memory shows up')
    assert.ok(a.includes('第一条'))
  } finally {
    ws.cleanup()
  }
})



test('project and session opt-outs survive reload, protect frozen prompts, writes and global recall', async t => {
  const a = makeTempWorkspace(), b = makeTempWorkspace()
  t.after(() => { a.cleanup(); b.cleanup() })
  const config = { settingsPath: join(a.cwd, 'settings.json'), storePath: join(a.cwd, 'memory.json'), language: 'en' as const }
  const ctx = makeCtx()
  await apply(ctx as unknown as Context, config)
  const request = ctx.registeredRoutes[0]!.handler
  const prompt = ctx.sections[0]!.text as (context: unknown) => string
  const first = makeExec(a.cwd, 'a1'), other = makeExec(a.cwd, 'a2'), external = makeExec(b.cwd, 'b1')
  const tool = (name: string) => ctx.registeredTools.find(tool => tool.name === name)!
  await tool('memoir_record').execute({ section: 'work', content: 'private-albatross' }, first)
  assert.match(prompt(first), /private-albatross/)
  assert.match(prompt(other), /private-albatross/)
  const url = '/api/dsh-memoir/scopes?path=' + encodeURIComponent(a.cwd) + '&sessionId=a1'
  const save = (patch: unknown, revision = 'empty') => callRoute(request, {
    url, method: 'PUT', headers: { 'content-type': 'application/json', 'if-match': revision }, body: JSON.stringify(patch),
  })
  assert.equal((await callRoute(request, { url: url.replace('a1', 'unknown') })).status, 403)
  assert.equal((await save({ overrides: { language: 'de' } })).status, 400)
  assert.equal((await save({ overrides: { autoDistillEvery: 0 } })).status, 400)
  const saved = await save({ sessionDisabled: true })
  assert.equal(saved.status, 200)
  assert.equal((await save({ disabled: true })).status, 409)
  assert.equal(prompt(first), '')
  assert.match(prompt(other), /private-albatross/)
  for (const name of ['memoir_record', 'memoir_update', 'memoir_read']) {
    const args = name === 'memoir_record' ? { section: 'work', content: 'blocked' } : name === 'memoir_update' ? { id: 'any', importance: 4 } : {}
    await assert.rejects(tool(name).execute(args, first), /disabled/)
  }
  const fresh = makeCtx()
  await apply(fresh as unknown as Context, config)
  assert.equal((fresh.sections[0]!.text as typeof prompt)(first), '')
  const read = (query: string) => tool('memoir_read').execute({ scope: 'all', query }, external)
  assert.match(JSON.stringify(await read('albatross')), /private-albatross/)
  const blocked = await save({ disabled: true, sessionDisabled: false }, (saved.envelope.value as { revision: string }).revision)
  assert.equal(blocked.status, 200)
  assert.equal(prompt(other), '')
  assert.equal((fresh.sections[0]!.text as typeof prompt)(other), '')
  for (const query of ['albatross', '']) assert.doesNotMatch(JSON.stringify(await read(query)), /private-albatross/)
  assert.equal((await callRoute(request, { url: '/api/dsh-memoir/entries', method: 'POST',
    headers: { 'content-type': 'application/json' }, body: JSON.stringify({ path: a.cwd, section: 'work', content: 'blocked' }) })).status, 403)
  assert.equal((await save({ disabled: false }, (blocked.envelope.value as { revision: string }).revision)).status, 200)
  assert.match(prompt(first), /private-albatross/)
})

test('workspace frequency inherits live defaults and disabled sessions never enqueue followups', async t => {
  const a = makeTempWorkspace(), b = makeTempWorkspace()
  t.after(() => { a.cleanup(); b.cleanup() })
  const ctx = makeCtx()
  await applyTest(ctx)
  const request = ctx.registeredRoutes[0]!.handler
  const messages: string[] = []
  const turn = (cwd: string, id: string, turn: number) => {
    const agent = { ...makeExec(cwd, id, turn).agent!, followup: () => messages.push(id) }
    ctx.listeners[0]!.listener({ agent, turn, signal: new AbortController().signal })
  }
  const url = '/api/dsh-memoir/scopes?path=' + encodeURIComponent(a.cwd) + '&sessionId=muted'
  const prompt = ctx.sections[0]!.text as (context: unknown) => string
  prompt(makeExec(a.cwd, 'muted'))
  const set = await callRoute(request, { url, method: 'PUT', headers: { 'content-type': 'application/json', 'if-match': 'empty' },
    body: JSON.stringify({ sessionDisabled: true, overrides: { autoDistillEvery: 2 } }) })
  assert.equal(set.status, 200)
  turn(a.cwd, 'a', 1)
  turn(b.cwd, 'b', 1)
  turn(a.cwd, 'muted', 1)
  turn(a.cwd, 'muted', 2)
  turn(a.cwd, 'a', 2)
  assert.deepEqual(messages, ['b', 'a'])
  await callRoute(request, { url: '/api/dsh-memoir/settings', method: 'PUT', headers: { 'content-type': 'application/json' },
    body: JSON.stringify({ autoDistill: false }) })
  turn(a.cwd, 'a', 3)
  turn(a.cwd, 'a', 4)
  assert.deepEqual(messages, ['b', 'a'])
})
