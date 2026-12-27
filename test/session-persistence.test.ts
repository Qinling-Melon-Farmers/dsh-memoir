import { setupData, fixtureSession, teardownSession, SessionStore } from './session-sdk-helper.ts'
/** Real npm AgentLoop + ToolRuntime + JSONL storage; no network or user data. */
import test from 'node:test'
import assert from 'node:assert/strict'
import { join } from 'node:path'
import { Context } from '@deepseek-ai/cordis'
import { SessionId } from '@deepseek-ai/dsh-session'
import { SessionProjectionRegistry } from '@deepseek-ai/dsh-session-projection'
import { LlmAdapter, LlmRuntime, ToolCallId, createUserMessage } from '@deepseek-ai/dsh-llm'
import type { ContentBlock, GenerateOptions, StreamChunk } from '@deepseek-ai/dsh-llm'
import { SystemPrompt } from '@deepseek-ai/dsh-system-prompt'
import { apply } from '../lib/index.js'
import { registerActivity } from '../lib/activity.js'
import { MemoirStore } from '../lib/store.js'
import { makeTempWorkspace } from './helpers.ts'
import { mountJsonlPersistence, sessionSdk } from './session-sdk-helper.ts'
import { mountAgentLoop, mountAgentRegistry, mountNativeTools } from './agent-sdk-helper.ts'

type BackendKind = 'none' | 'zstd' | 'sqlite'
const backendKinds: BackendKind[] = ['none', 'zstd']
if (process.env.DSH_COMPAT_SWAP?.startsWith('0.4.0-') === true || process.env.DSH_COMPAT_SWAP === '0.2.3-alpha.3' || process.env.DSH_COMPAT_SWAP?.startsWith('0.3.0-') === true) backendKinds.push('sqlite')
async function mountPersistence(ctx: Context, root: string, kind: BackendKind) {
  if (kind !== 'sqlite') return mountJsonlPersistence(ctx, { root, compression: kind })
  const module = await sessionSdk().load('@deepseek-ai/dsh-session-persistence-sqlite')
  await module.apply(ctx, { root, compression: 'none', coldAfterDays: 0 })
  return ctx.sessionPersistence
}

for (const compression of backendKinds) for (const outcome of ['record', 'update', 'unresolved', 'failed'] as const) {
  test(`official tool results survive live ${compression === 'sqlite' ? 'SQLite' : `JSONL ${compression}`} persistence and cold reopen: ${outcome}`, { timeout: 15_000 }, async () => {
    const ws = makeTempWorkspace()
    const ctx = new Context(), coldCtx = new Context()
    try {
      await setupData(ctx)
      new SessionProjectionRegistry(ctx)
      new SessionStore(ctx)
      await mountAgentRegistry(ctx)
      new LlmRuntime(ctx)
      await ctx.plugin(SystemPrompt, {})
      await mountNativeTools(ctx)
      const root = join(ws.cwd, 'sessions')
      const backend = await mountPersistence(ctx, root, compression)
      const storePath = join(ws.cwd, 'memory.json')
      const payload = { section: 'actions', title: 'Release protocol', content: 'Always run tests before publishing a package.' }
      const seed = outcome === 'unresolved' || outcome === 'update'
        ? new MemoirStore(storePath).record(ws.cwd, payload as Parameters<MemoirStore['record']>[1]) : undefined
      const toolName = outcome === 'failed' || outcome === 'update' ? 'memoir_update' : 'memoir_record'
      const args = toolName === 'memoir_update' ? { id: seed?.id ?? 'missing', importance: 5 } : payload
      let requests = 0
      class Adapter extends LlmAdapter {
        async *stream(options: GenerateOptions): AsyncIterable<StreamChunk> {
          options.signal?.throwIfAborted()
          assert.ok(requests < 3)
          const blocks: ContentBlock[] = requests++ === 0
            ? [{ type: 'tool-call', id: ToolCallId('write'), name: toolName, arguments: JSON.stringify(args) }]
            : [{ type: 'text', text: 'Original task answer remains readable.' }]
          for (const [index, block] of blocks.entries()) {
            yield { type: 'block-start', index, blockType: block.type }
            yield { type: 'block-end', index, block }
          }
          yield { type: 'finish', reason: { kind: requests === 1 ? 'tool-calls' : 'stop' } }
        }
      }
      ctx.llm.registerAdapter(['fixture'], new Adapter())
      const loop = await mountAgentLoop(ctx, 1)
      // Only the HTTP server is replaced: the plugin, event subscriptions,
      // tools, session, projection and agent execution use the real SDK.
      const pluginCtx = {
        sessionProjections: ctx.sessionProjections, tools: ctx.tools, systemPrompt: ctx.systemPrompt,
        on: ctx.on.bind(ctx), effect: ctx.effect.bind(ctx),
        webServer: { register: () => () => {} },
      } as unknown as Context
      await apply(pluginCtx, { storePath, settingsPath: join(ws.cwd, 'settings.json'), autoDistill: false })
      const activity = await registerActivity(ctx.sessionProjections)
      const agent = await loop.create(SessionId(`persistence-${outcome}`), { provider: 'fixture', model: 'fixture' }, { cwd: ws.cwd })
      agent.followup(createUserMessage({ source: { kind: 'user' }, content: [{ type: 'text', text: 'Save the verified memory.' }] }))
      await agent.whenIdle()
      assert.equal(requests, 2)
      const firstTurnEvents = agent.session.snapshotEvents()
      assert.equal(firstTurnEvents.some(event => event.type === 'dsh-memoir/written'), false)
      const result = firstTurnEvents.find(event => event.type === 'tool/result')!
      assert.ok(result)
      const committed = outcome === 'record' || outcome === 'update'
      assert.equal(result.data.message.isError, outcome === 'failed')
      if (outcome !== 'failed') assert.deepEqual(result.data.meta, { memoir: { version: 1, persisted: committed } })
      assert.equal(activity.stateOf(agent.session).recorded, committed)

      // A later user follow-up must not inherit a stale write receipt.
      agent.followup(createUserMessage({ source: { kind: 'user' }, content: [{ type: 'text', text: 'Continue the conversation.' }] }))
      await agent.whenIdle()
      assert.equal(requests, 3)
      const events = agent.session.snapshotEvents()
      assert.equal(events.some(event => event.type === 'dsh-memoir/written'), false)
      assert.equal(activity.stateOf(agent.session).recorded, false)

      // AgentLoop owns the write handle; real session/event routing must persist
      // every tool result. Never manually append snapshotEvents to fake routing.
      await backend.flush()
      const coldBackend = await mountPersistence(coldCtx, root, compression)
      const reader = await coldBackend.open(agent.session.id, 'read')
      try {
        const read = await reader.read()
        assert.deepEqual(read.events, events, 'cold reader accepts the entire history unchanged')
        const replay = new Context()
        try {
          await setupData(replay)
          const projections = new SessionProjectionRegistry(replay)
          const observer = await registerActivity(projections)
          const cold = await fixtureSession(replay, reader.id, read.events, reader.header)
          assert.equal(observer.stateOf(cold).recorded, false)
        } finally { await replay.fiber.dispose() }
        assert.ok(JSON.stringify(read.events).includes('Original task answer remains readable.'))
      } finally { await reader.close() }
    } finally { await ctx.fiber.dispose(); await coldCtx.fiber.dispose(); ws.cleanup() }
  })
}

for (const compression of ['none', 'zstd'] as const) {
  test(`JSONL ${compression} teardown drains routed events and releases write ownership`, async () => {
    const ws = makeTempWorkspace()
    const ctx = new Context(), coldCtx = new Context()
    try {
      await setupData(ctx)
      new SessionProjectionRegistry(ctx)
      const sessions = new SessionStore(ctx)
      const root = join(ws.cwd, 'sessions')
      const backend = await mountJsonlPersistence(ctx, { root, compression })
      const session = await teardownSession(ctx, sessions, backend, SessionId('teardown'), ws.cwd)
      session.append('user/message', createUserMessage({ source: { kind: 'user' },
        content: [{ type: 'text', text: 'Buffered before teardown' }] }), { surfaceOp: 'append' })
      const events = session.snapshotEvents()
      assert.equal(events.length, 1)
      // No explicit flush after the append: disposal must drain the live buffer.
      await ctx.fiber.dispose()
      const cold = await mountJsonlPersistence(coldCtx, { root, compression })
      const successor = await cold.open(session.id, 'write')
      try { assert.deepEqual((await successor.read()).events, events) }
      finally { await successor.close() }
    } finally { await ctx.fiber.dispose(); await coldCtx.fiber.dispose(); ws.cleanup() }
  })
}
