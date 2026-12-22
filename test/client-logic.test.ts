/**
 * Pure client-logic tests (no DOM, no React): panel controller state machine,
 * i18n dictionaries, the API client against an injected fetch, and the cwd
 * tracker against a mock sessions service. The leaf modules are imported as
 * source .ts (Node type stripping) — they are dependency-free by design.
 */

import { test } from 'node:test'
import assert from 'node:assert/strict'
import { PanelController } from '../src/client/controller.ts'
import { MemoirApi, MemoirApiError, readEnvelope, query } from '../src/client/api.ts'
import { createCwdTracker, readCwd } from '../src/client/cwd.ts'
import type { SessionsLike } from '../src/client/cwd.ts'
import { dictionaries, detectLanguage, translate, SECTION_KEYS } from '../src/client/i18n.ts'

// -------------------------------------------------------------- controller

test('PanelController starts closed and toggles/open/close', () => {
  const controller = new PanelController()
  assert.deepEqual(controller.getSnapshot(), { panelOpen: false })
  let notified = 0
  const dispose = controller.subscribe(() => { notified += 1 })
  controller.toggle()
  assert.equal(controller.getSnapshot().panelOpen, true)
  controller.open()
  assert.equal(notified, 1, 'open while open does not notify')
  controller.close()
  assert.equal(controller.getSnapshot().panelOpen, false)
  assert.equal(notified, 2)
  dispose()
  controller.toggle()
  assert.equal(notified, 2, 'unsubscribed listener no longer notified')
})

// ------------------------------------------------------------------ i18n

test('dictionaries are complete: every zh key exists in en and vice versa', () => {
  const zhKeys = Object.keys(dictionaries.zh)
  const enKeys = Object.keys(dictionaries.en)
  assert.deepEqual([...zhKeys].sort(), [...enKeys].sort(), 'key sets must match')
  for (const key of zhKeys) assert.notEqual(dictionaries.en[key], undefined)
})

test('translate falls back to en for unknown languages', () => {
  assert.equal(translate('zh', 'entry.label'), '记忆')
  assert.equal(translate('en', 'entry.label'), 'Memory')
  assert.equal(translate('fr', 'entry.label'), 'Memory')
  assert.equal(translate('zh', 'nope'), 'nope')
})

test('detectLanguage reads the html lang prefix', () => {
  assert.equal(detectLanguage({ documentElement: { lang: 'zh-CN' } }), 'zh')
  assert.equal(detectLanguage({ documentElement: { lang: 'en' } }), 'en')
  assert.equal(detectLanguage(undefined), 'en')
})

test('section keys cover the canonical four', () => {
  assert.deepEqual(SECTION_KEYS, ['work', 'lessons', 'actions', 'note'])
})

// -------------------------------------------------------------------- api

const envelopeResponse = (status: number, body: string) => ({
  status,
  ok: status >= 200 && status < 300,
  json: async () => JSON.parse(body) as unknown,
})

test('query builds a search string, omitting empties', () => {
  assert.equal(query({}), '')
  assert.equal(query({ path: 'C:\\x', section: undefined, query: '' }), '?path=' + encodeURIComponent('C:\\x'))
})

test('readEnvelope unwraps ok values and throws on route errors', async () => {
  assert.deepEqual(await readEnvelope(envelopeResponse(200, JSON.stringify({ ok: true, value: { x: 1 } }))), { x: 1 })
  await assert.rejects(
    () => readEnvelope(envelopeResponse(400, JSON.stringify({ ok: false, error: { code: 'x', message: '坏请求' } }))),
    (e: unknown) => e instanceof MemoirApiError && e.message === '坏请求',
  )
  await assert.rejects(
    () => readEnvelope(envelopeResponse(200, 'not json')),
    /invalid JSON/,
  )
  await assert.rejects(
    () => readEnvelope(envelopeResponse(500, 'oops')),
    /HTTP 500/,
  )
})

test('MemoirApi.project calls the right URL and unwraps the envelope', async () => {
  const calls: Array<{ url: string; init?: unknown }> = []
  const fetchImpl = async (url: string) => {
    calls.push({ url })
    return envelopeResponse(200, JSON.stringify({ ok: true, value: { project: { path: 'C:\\x', entries: [] } } }))
  }
  const api = new MemoirApi(fetchImpl)
  const value = await api.project('C:\\x', { section: 'lessons' })
  assert.equal(value.project.path, 'C:\\x')
  assert.equal(calls.length, 1)
  assert.equal(calls[0]?.url, '/api/dsh-memoir/project?path=' + encodeURIComponent('C:\\x') + '&section=lessons')
})

test('MemoirApi.record posts JSON with the CSRF content-type', async () => {
  const calls: Array<{ url: string; init?: { method?: string; headers?: Record<string, string>; body?: string } }> = []
  const fetchImpl = async (url: string, init?: unknown) => {
    calls.push({ url, init: init as { method: string; headers: Record<string, string>; body: string } })
    return envelopeResponse(200, JSON.stringify({ ok: true, value: { action: 'recorded', recorded: true, entry: { id: 'e1' }, candidates: [] } }))
  }
  const api = new MemoirApi(fetchImpl)
  const value = await api.record({ path: 'C:\\x', section: 'work', title: 't', content: 'c' })
  assert.equal(value.entry?.id, 'e1')
  assert.equal(value.action, 'recorded')
  assert.equal(calls[0]?.url, '/api/dsh-memoir/entries')
  assert.equal(calls[0]?.init?.method, 'POST')
  assert.match(calls[0]?.init?.headers?.['content-type'] ?? '', /application\/json/)
  assert.deepEqual(JSON.parse(calls[0]?.init?.body ?? '{}'), { path: 'C:\\x', section: 'work', title: 't', content: 'c' })
})

test('MemoirApi.remove deletes by id', async () => {
  const calls: Array<{ init?: { method?: string; body?: string } }> = []
  const fetchImpl = async (_url: string, init?: unknown) => {
    calls.push({ init: init as { method: string; body: string } })
    return envelopeResponse(200, JSON.stringify({ ok: true, value: { removed: true } }))
  }
  const api = new MemoirApi(fetchImpl)
  const value = await api.remove({ path: 'C:\\x', id: 'e9' })
  assert.equal(value.removed, true)
  assert.equal(calls[0]?.init?.method, 'DELETE')
  assert.deepEqual(JSON.parse(calls[0]?.init?.body ?? '{}'), { path: 'C:\\x', id: 'e9' })
})

test('MemoirApi.update patches content and lifecycle fields', async () => {
  const calls: Array<{ url: string; init?: { method?: string; body?: string } }> = []
  const fetchImpl = async (url: string, init?: unknown) => {
    calls.push({ url, init: init as { method: string; body: string } })
    return envelopeResponse(200, JSON.stringify({ ok: true, value: { entry: { id: 'e9' }, updated: true } }))
  }
  const api = new MemoirApi(fetchImpl)
  const value = await api.update({ path: 'C:\\x', id: 'e9', section: 'actions', title: null, content: 'new', status: 'superseded', supersedes: ['e1'] })
  assert.equal(value.updated, true)
  assert.equal(calls[0]?.url, '/api/dsh-memoir/entries')
  assert.equal(calls[0]?.init?.method, 'PATCH')
  assert.deepEqual(JSON.parse(calls[0]?.init?.body ?? '{}'), {
    path: 'C:\\x',
    id: 'e9',
    section: 'actions',
    title: null,
    content: 'new',
    status: 'superseded',
    supersedes: ['e1'],
  })
})

test('MemoirApi settings methods use JSON-protected live-policy routes', async () => {
  const calls: Array<{ url: string; init?: { method?: string; headers?: Record<string, string>; body?: string } }> = []
  const snapshot = {
    settings: {
      language: 'zh' as const,
      announceToAgent: true,
      autoDistill: true,
      autoDistillEvery: 2,
      autoDistillCooldownMin: 3,
      autoDistillMinTools: 4,
      hotMemoryTokens: 700,
      hotMemoryMaxTokens: 900,
      readDefaultLimit: 6,
      readMaxLimit: 24,
      sessionSnapshotMax: 64,
      queryCacheSize: 48,
    },
    source: 'web',
  }
  const fetchImpl = async (url: string, init?: unknown) => {
    calls.push({ url, init: init as { method?: string; headers?: Record<string, string>; body?: string } })
    return envelopeResponse(200, JSON.stringify({ ok: true, value: snapshot }))
  }
  const api = new MemoirApi(fetchImpl)
  assert.deepEqual(await api.settings(), snapshot)
  assert.deepEqual(await api.updateSettings(snapshot.settings), snapshot)
  assert.deepEqual(await api.resetSettings(), snapshot)
  assert.deepEqual(calls.map((call) => [call.url, call.init?.method]), [
    ['/api/dsh-memoir/settings', undefined],
    ['/api/dsh-memoir/settings', 'PUT'],
    ['/api/dsh-memoir/settings', 'DELETE'],
  ])
  assert.match(calls[1]?.init?.headers?.['content-type'] ?? '', /application\/json/)
  assert.deepEqual(JSON.parse(calls[1]?.init?.body ?? '{}'), snapshot.settings)
  assert.equal(calls[2]?.init?.body, '{}')
})

test('MemoirApi.global aggregates via the global route', async () => {
  const fetchImpl = async () =>
    envelopeResponse(200, JSON.stringify({ ok: true, value: { projects: [{ key: 'k', path: 'p', title: 't', updatedAt: 1, entries: [] }] } }))
  const api = new MemoirApi(fetchImpl)
  const value = await api.global()
  assert.equal(value.projects.length, 1)
})

test('MemoirApi.search queries the ranked endpoint with scope and path', async () => {
  const calls: string[] = []
  const fetchImpl = async (url: string) => {
    calls.push(url)
    return envelopeResponse(200, JSON.stringify({ ok: true, value: { results: [{ projectPath: 'C:\\x', entry: { id: 'e1', section: 'work', content: 'c', time: 1 }, score: 4.2 }] } }))
  }
  const api = new MemoirApi(fetchImpl)
  const value = await api.search({ scope: 'project', path: 'C:\\x', query: 'cache', limit: 8 })
  assert.equal(value.results.length, 1)
  assert.equal(value.results[0]?.score, 4.2)
  assert.equal(calls[0], '/api/dsh-memoir/search?scope=project&path=' + encodeURIComponent('C:\\x') + '&query=cache&limit=8')
})

test('MemoirApi.hotMemory reads the inspector preview', async () => {
  const calls: string[] = []
  const fetchImpl = async (url: string) => {
    calls.push(url)
    return envelopeResponse(200, JSON.stringify({ ok: true, value: { hotMemory: { text: 't', selected: [], total: 1, estimatedTokens: 9 } } }))
  }
  const api = new MemoirApi(fetchImpl)
  const value = await api.hotMemory('C:\\x')
  assert.equal(value.hotMemory?.total, 1)
  assert.equal(calls[0], '/api/dsh-memoir/hot-memory?path=' + encodeURIComponent('C:\\x'))
})

// -------------------------------------------------------------------- cwd

/** Mock client sessions service: snapshot + subscription, like the runtime's. */
function makeSessions(initial: { current?: string; byId: Record<string, { cwd?: string }> }): SessionsLike & { _switch(next: { current?: string; byId: Record<string, { cwd?: string }> }): void } {
  const state = { current: initial.current, byId: initial.byId }
  const listeners = new Set<() => void>()
  return {
    list: {
      getSnapshot: () => ({ current: state.current, byId: state.byId }),
      subscribe: (fn) => {
        listeners.add(fn)
        return () => { listeners.delete(fn) }
      },
    },
    _switch(next) {
      state.current = next.current
      state.byId = next.byId
      for (const fn of [...listeners]) fn()
    },
  }
}

test('readCwd extracts the active session cwd, empty otherwise', () => {
  const sessions = makeSessions({ current: 's1', byId: { s1: { cwd: 'C:\\proj' } } })
  assert.equal(readCwd(sessions), 'C:\\proj')
  assert.equal(readCwd(makeSessions({ current: undefined, byId: {} })), '')
  assert.equal(readCwd(makeSessions({ current: 's9', byId: {} })), '')
})

test('createCwdTracker follows session switches and disposes', () => {
  const sessions = makeSessions({ current: 's1', byId: { s1: { cwd: 'C:\\a' }, s2: { cwd: 'C:\\b' } } })
  const tracker = createCwdTracker(sessions)
  assert.equal(tracker.getSnapshot(), 'C:\\a')
  let notified = 0
  const dispose = tracker.subscribe(() => { notified += 1 })
  sessions._switch({ current: 's2', byId: sessions.list.getSnapshot().byId })
  assert.equal(tracker.getSnapshot(), 'C:\\b')
  assert.equal(notified, 1)
  sessions._switch({ current: 's2', byId: sessions.list.getSnapshot().byId })
  assert.equal(notified, 1, 'same cwd does not notify')
  dispose()
  sessions._switch({ current: 's1', byId: sessions.list.getSnapshot().byId })
  assert.equal(notified, 1, 'disposed subscription does not notify')
})

test('health API sends read-only project query and revision-guarded individual updates', async () => {
  const calls: Array<{ url: string; init?: RequestInit }> = []
  const api = new MemoirApi(async (url, init) => {
    calls.push({ url, init })
    return envelopeResponse(200, JSON.stringify({ ok: true, value: url.includes('/health') ? { items: [], entries: [] } : { updated: true } }))
  })
  assert.deepEqual(await api.health('C:\\project name'), { items: [], entries: [] })
  assert.equal(calls[0].url, '/api/dsh-memoir/health?path=C%3A%5Cproject+name')
  assert.equal(calls[0].init, undefined)
  await api.update({ path: 'p', id: 'keep', expectedRevision: 'r1', supersedes: ['old'], targetRevisions: { old: 'r2' } })
  assert.equal(calls[1].init?.method, 'PATCH')
  assert.deepEqual(JSON.parse(String(calls[1].init?.body)), { path: 'p', id: 'keep', expectedRevision: 'r1', supersedes: ['old'], targetRevisions: { old: 'r2' } })
  await api.record({ path: 'p', section: 'note', content: 'new', resolution: 'update', targetId: 'old', expectedRevision: 'r2' })
  assert.equal(JSON.parse(String(calls[2].init?.body)).expectedRevision, 'r2')
})

test('API errors retain HTTP conflict status', async () => {
  await assert.rejects(() => readEnvelope(envelopeResponse(409, JSON.stringify({ ok: false, error: { message: 'stale' } }))),
    (error: unknown) => error instanceof MemoirApiError && error.status === 409)
})
