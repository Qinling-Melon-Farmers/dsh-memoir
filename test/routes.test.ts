/**
 * Route tests: the /api/dsh-memoir prefix handler — reads, writes, CSRF
 * content-type gate, payload validation, and envelope shapes.
 */

import { test } from 'node:test'
import assert from 'node:assert/strict'
import { existsSync, readFileSync, rmSync } from 'node:fs'
import { join } from 'node:path'
import { MemoirStore, PROJECT_FILE } from '../lib/store.js'
import { RetrievalEngine } from '../lib/retrieval.js'
import { makeRoutes, json, readJsonBody } from '../lib/routes.js'
import { DEFAULT_MEMOIR_SETTINGS, MemoirSettingsStore } from '../lib/settings.js'
import { callRoute, makeReq, makeRes, makeTempStorePath, makeTempWorkspace } from './helpers.ts'

const JSON_HEADERS = { 'content-type': 'application/json' }

test('route registration returns one prefix route', () => {
  const routes = makeRoutes(new MemoirStore(makeTempStorePath()))
  assert.equal(routes.length, 1)
  assert.equal(routes[0]?.kind, 'prefix')
  assert.equal(routes[0]?.path, '/api/dsh-memoir')
  assert.equal(typeof routes[0]?.handler, 'function')
})

test('readJsonBody parses json, rejects garbage and oversized payloads', async () => {
  assert.deepEqual(await readJsonBody(makeReq({ body: '{"a":1}' })), { a: 1 })
  assert.equal(await readJsonBody(makeReq({ body: 'not json' })), null)
  assert.equal(await readJsonBody(makeReq({})), null)
  assert.equal(await readJsonBody(makeReq({ body: '{"x":"' + 'a'.repeat(1 << 21) + '"}' })), null)
})

test('json writes the envelope', () => {
  const res = makeRes()
  json(res, { ok: true, value: { x: 1 } })
  assert.equal((res as unknown as { statusCode: number }).statusCode, 200)
  assert.match((res as unknown as { headers: Record<string, string> }).headers['content-type'] ?? '', /application\/json/)
  assert.deepEqual(JSON.parse((res as unknown as { body: string }).body), { ok: true, value: { x: 1 } })
})

test('GET project returns an empty project shape for unknown paths', async () => {
  const routes = makeRoutes(new MemoirStore(makeTempStorePath()))
  const handler = routes[0]!.handler
  const { status, envelope } = await callRoute(handler, { url: '/api/dsh-memoir/project?path=' + encodeURIComponent('C:\\nope') })
  assert.equal(status, 200)
  assert.equal(envelope.ok, true)
  const project = (envelope.value as { project: { path: string; entries: unknown[] } }).project
  assert.equal(project.path, 'C:\\nope')
  assert.deepEqual(project.entries, [])
})

test('GET project with missing path is a 400', async () => {
  const handler = makeRoutes(new MemoirStore(makeTempStorePath()))[0]!.handler
  const { status, envelope } = await callRoute(handler, { url: '/api/dsh-memoir/project' })
  assert.equal(status, 400)
  assert.equal(envelope.ok, false)
  assert.equal(envelope.error?.code, 'bad-request')
})

test('GET project with invalid section is a 400', async () => {
  const handler = makeRoutes(new MemoirStore(makeTempStorePath()))[0]!.handler
  const { status } = await callRoute(handler, { url: '/api/dsh-memoir/project?path=C%3A%5Cx&section=bogus' })
  assert.equal(status, 400)
})

test('GET project returns entries with section and query filters', async () => {
  const ws = makeTempWorkspace()
  try {
    const store = new MemoirStore(makeTempStorePath())
    const a = store.record(ws.cwd, { section: 'lessons', title: '踩坑', content: '先备份' })
    store.record(ws.cwd, { section: 'work', content: '开发' })
    const handler = makeRoutes(store)[0]!.handler

    const all = await callRoute(handler, { url: '/api/dsh-memoir/project?path=' + encodeURIComponent(ws.cwd) })
    assert.equal(all.status, 200)
    const allProject = (all.envelope.value as { project: { entries: unknown[]; title: string } }).project
    assert.equal(allProject.entries.length, 2)
    assert.ok(allProject.title.length > 0)

    const lessons = await callRoute(handler, { url: '/api/dsh-memoir/project?path=' + encodeURIComponent(ws.cwd) + '&section=lessons' })
    const lessonsProject = (lessons.envelope.value as { project: { entries: Array<{ id: string }> } }).project
    assert.equal(lessonsProject.entries.length, 1)
    assert.equal(lessonsProject.entries[0]?.id, a.id)

    const hit = await callRoute(handler, { url: '/api/dsh-memoir/project?path=' + encodeURIComponent(ws.cwd) + '&query=' + encodeURIComponent('备份') })
    const hitProject = (hit.envelope.value as { project: { entries: Array<{ content: string }> } }).project
    assert.equal(hitProject.entries.length, 1)
    assert.equal(hitProject.entries[0]?.content, '先备份')
  } finally {
    ws.cleanup()
  }
})

test('GET global aggregates projects newest-first', async () => {
  const a = makeTempWorkspace()
  const b = makeTempWorkspace()
  try {
    const store = new MemoirStore(makeTempStorePath())
    store.record(a.cwd, { section: 'work', content: 'A' })
    const archived = store.record(a.cwd, { section: 'lessons', content: 'A archived' })
    store.update(a.cwd, archived.id, { status: 'archived' })
    // Guarantee b's updatedAt is strictly newer (same-ms ties are possible).
    const waitUntil = Date.now() + 5
    while (Date.now() < waitUntil) { /* busy-wait for a fresh millisecond */ }
    store.record(b.cwd, { section: 'work', content: 'B' })
    const handler = makeRoutes(store)[0]!.handler
    const { status, envelope } = await callRoute(handler, { url: '/api/dsh-memoir/global' })
    assert.equal(status, 200)
    const projects = (envelope.value as { projects: Array<{ path: string; entries: unknown[]; stats: { total: number; active: number; superseded: number; archived: number } }> }).projects
    assert.equal(projects.length, 2)
    // b was recorded later → sorts first (newest-first).
    assert.equal(projects[0]?.path, b.cwd)
    const projectA = projects.find((project) => project.path === a.cwd)
    assert.equal(projectA?.entries.length, 1, 'default response still includes active entries only')
    assert.deepEqual(projectA?.stats, { total: 2, active: 1, superseded: 0, archived: 1 })
  } finally {
    a.cleanup()
    b.cleanup()
  }
})

test('POST entries records and regenerates the project file', async () => {
  const ws = makeTempWorkspace()
  try {
    const store = new MemoirStore(makeTempStorePath())
    const handler = makeRoutes(store)[0]!.handler
    const { status, envelope } = await callRoute(handler, {
      method: 'POST',
      url: '/api/dsh-memoir/entries',
      headers: JSON_HEADERS,
      body: JSON.stringify({ path: ws.cwd, section: 'actions', title: '行动', content: '发布前跑测试', sessionId: 'spoofed-browser-source' }),
    })
    assert.equal(status, 200)
    assert.equal(envelope.ok, true)
    const value = envelope.value as { action: string; recorded: boolean; entry: { id: string; source?: unknown } }
    const entry = value.entry
    assert.equal(value.action, 'recorded')
    assert.equal(value.recorded, true)
    assert.ok(entry.id.length > 0)
    assert.equal(entry.source, undefined, 'browser payload cannot spoof trusted provenance')
    assert.ok(existsSync(join(ws.cwd, PROJECT_FILE)))
    assert.ok(readFileSync(join(ws.cwd, PROJECT_FILE), 'utf8').includes('发布前跑测试'))
  } finally {
    ws.cleanup()
  }
})

test('POST entries requires an explicit resolution for similar memories', async () => {
  const ws = makeTempWorkspace()
  try {
    const store = new MemoirStore(makeTempStorePath())
    store.record(ws.cwd, { section: 'lessons', title: 'Windows 路径规范', content: '统一使用 projectKey 规范化盘符与分隔符' })
    const retrieval = new RetrievalEngine(store)
    const handler = makeRoutes(store, undefined, retrieval)[0]!.handler
    const body = { path: ws.cwd, section: 'lessons', title: 'Windows 路径规范', content: '统一使用 projectKey 规范化盘符与分隔符' }

    const preflight = await callRoute(handler, { method: 'POST', url: '/api/dsh-memoir/entries', headers: JSON_HEADERS, body: JSON.stringify(body) })
    const pending = preflight.envelope.value as { action: string; recorded: boolean; candidates: unknown[] }
    assert.equal(pending.action, 'needs-resolution')
    assert.equal(pending.recorded, false)
    assert.equal(pending.candidates.length, 1)
    assert.equal(store.entries(ws.cwd).length, 1)

    const invalidTarget = await callRoute(handler, {
      method: 'POST',
      url: '/api/dsh-memoir/entries',
      headers: JSON_HEADERS,
      body: JSON.stringify({ ...body, resolution: 'update', targetId: 'not-a-candidate' }),
    })
    assert.equal(invalidTarget.status, 400)
    assert.equal(invalidTarget.envelope.error?.code, 'bad-request')
    assert.equal(store.entries(ws.cwd).length, 1)

    const forced = await callRoute(handler, {
      method: 'POST',
      url: '/api/dsh-memoir/entries',
      headers: JSON_HEADERS,
      body: JSON.stringify({ ...body, resolution: 'force-record' }),
    })
    assert.equal((forced.envelope.value as { action: string }).action, 'force-recorded')
    assert.equal(store.entries(ws.cwd).length, 2)
  } finally {
    ws.cleanup()
  }
})

test('POST without application/json is a 415 (CSRF gate)', async () => {
  const handler = makeRoutes(new MemoirStore(makeTempStorePath()))[0]!.handler
  const { status, envelope } = await callRoute(handler, {
    method: 'POST',
    url: '/api/dsh-memoir/entries',
    headers: { 'content-type': 'text/plain' },
    body: JSON.stringify({ path: 'C:\\x', section: 'work', content: 'x' }),
  })
  assert.equal(status, 415)
  assert.equal(envelope.error?.code, 'content-type')
})

test('settings route reads, persists, validates, and resets the live auto-distill policy', async () => {
  const path = makeTempStorePath()
  try {
    const provider = new MemoirSettingsStore(DEFAULT_MEMOIR_SETTINGS, path)
    const handler = makeRoutes(new MemoirStore(makeTempStorePath()), undefined, undefined, undefined, undefined, undefined, provider)[0]!.handler
    const initial = await callRoute(handler, { url: '/api/dsh-memoir/settings' })
    assert.deepEqual(initial.envelope.value, {
      settings: DEFAULT_MEMOIR_SETTINGS,
      source: 'profile',
      revision: 'profile',
    })

    const saved = await callRoute(handler, {
      method: 'PUT',
      url: '/api/dsh-memoir/settings',
      headers: JSON_HEADERS,
      body: JSON.stringify({
        ...DEFAULT_MEMOIR_SETTINGS,
        announceToAgent: false,
        autoDistill: false,
        autoDistillEvery: 3,
        autoDistillCooldownMin: 2.5,
        autoDistillMinTools: 4,
        hotMemoryTokens: 600,
        hotMemoryMaxTokens: 800,
      }),
    })
    assert.equal(saved.status, 200)
    assert.equal((saved.envelope.value as { source: string }).source, 'web')
    assert.equal(provider.get().settings.autoDistillEvery, 3)
    assert.equal(provider.get().settings.announceToAgent, false)
    assert.equal(provider.get().settings.hotMemoryTokens, 600)

    const stale = await callRoute(handler, {
      method: 'PATCH', url: '/api/dsh-memoir/settings',
      headers: { ...JSON_HEADERS, 'if-match': 'profile' },
      body: JSON.stringify({ autoDistillEvery: 9 }),
    })
    assert.equal(stale.status, 409)
    assert.equal(provider.get().settings.autoDistillEvery, 3)
    const staleReset = await callRoute(handler, {
      method: 'DELETE', url: '/api/dsh-memoir/settings',
      headers: { ...JSON_HEADERS, 'if-match': 'profile' }, body: '{}',
    })
    assert.equal(staleReset.status, 409)

    const invalid = await callRoute(handler, {
      method: 'PUT',
      url: '/api/dsh-memoir/settings',
      headers: JSON_HEADERS,
      body: JSON.stringify({ autoDistillEvery: 0 }),
    })
    assert.equal(invalid.status, 400)
    assert.equal(provider.get().settings.autoDistillEvery, 3, 'invalid update leaves live policy unchanged')

    const reset = await callRoute(handler, { method: 'DELETE', url: '/api/dsh-memoir/settings', headers: JSON_HEADERS, body: '{}' })
    assert.equal(reset.status, 200)
    assert.equal((reset.envelope.value as { source: string }).source, 'profile')
    assert.equal(provider.get().settings.autoDistillEvery, 1)

    const missing = await callRoute(makeRoutes(new MemoirStore(makeTempStorePath()))[0]!.handler, { url: '/api/dsh-memoir/settings' })
    assert.equal(missing.status, 404)
  } finally {
    rmSync(path, { force: true })
  }
})

test('route errors follow the live agent language', async () => {
  const path = makeTempStorePath()
  try {
    const provider = new MemoirSettingsStore({ ...DEFAULT_MEMOIR_SETTINGS, language: 'en' }, path)
    const handler = makeRoutes(new MemoirStore(makeTempStorePath()), undefined, undefined, undefined, undefined, undefined, provider)[0]!.handler
    const english = await callRoute(handler, {
      method: 'POST',
      url: '/api/dsh-memoir/entries',
      headers: JSON_HEADERS,
      body: JSON.stringify({ path: 'relative', section: 'work', content: 'x' }),
    })
    assert.equal(english.envelope.error?.message, 'path must be an absolute workspace path')

    provider.update({ language: 'zh' })
    const chinese = await callRoute(handler, {
      method: 'POST',
      url: '/api/dsh-memoir/entries',
      headers: JSON_HEADERS,
      body: JSON.stringify({ path: 'relative', section: 'work', content: 'x' }),
    })
    assert.equal(chinese.envelope.error?.message, 'path 必须是绝对工作区路径')
  } finally {
    rmSync(path, { force: true })
  }
})

test('POST rejects malformed payloads', async () => {
  const handler = makeRoutes(new MemoirStore(makeTempStorePath()))[0]!.handler
  for (const payload of [
    { path: 'relative', section: 'work', content: 'x' },
    { path: 'C:\\x', section: 'bogus', content: 'x' },
    { path: 'C:\\x', section: 'work' },
    'garbage',
  ]) {
    const { status } = await callRoute(handler, {
      method: 'POST',
      url: '/api/dsh-memoir/entries',
      headers: JSON_HEADERS,
      body: typeof payload === 'string' ? payload : JSON.stringify(payload),
    })
    assert.equal(status, 400)
  }
  const bad = await callRoute(handler, { method: 'POST', url: '/api/dsh-memoir/entries', headers: JSON_HEADERS, body: 'not json' })
  assert.equal(bad.status, 400)
})

test('DELETE removes an entry and updates the file', async () => {
  const ws = makeTempWorkspace()
  try {
    const store = new MemoirStore(makeTempStorePath())
    const entry = store.record(ws.cwd, { section: 'note', content: '待删' })
    const handler = makeRoutes(store)[0]!.handler
    const ok = await callRoute(handler, {
      method: 'DELETE',
      url: '/api/dsh-memoir/entries',
      headers: JSON_HEADERS,
      body: JSON.stringify({ path: ws.cwd, id: entry.id }),
    })
    assert.equal(ok.status, 200)
    assert.equal((ok.envelope.value as { removed: boolean }).removed, true)
    assert.equal(store.entries(ws.cwd).length, 0)
    const again = await callRoute(handler, {
      method: 'DELETE',
      url: '/api/dsh-memoir/entries',
      headers: JSON_HEADERS,
      body: JSON.stringify({ path: ws.cwd, id: entry.id }),
    })
    assert.equal((again.envelope.value as { removed: boolean }).removed, false)
  } finally {
    ws.cleanup()
  }
})

test('PATCH updates lifecycle metadata and active is the default read filter', async () => {
  const ws = makeTempWorkspace()
  try {
    const store = new MemoirStore(makeTempStorePath())
    const entry = store.record(ws.cwd, { section: 'work', content: '可归档' })
    const handler = makeRoutes(store)[0]!.handler
    const updated = await callRoute(handler, {
      method: 'PATCH',
      url: '/api/dsh-memoir/entries',
      headers: JSON_HEADERS,
      body: JSON.stringify({
        path: ws.cwd,
        id: entry.id,
        section: 'actions',
        title: '已更新',
        content: '新的结论',
        status: 'archived',
        pinned: true,
      }),
    })
    assert.equal(updated.status, 200)
    const updatedEntry = (updated.envelope.value as { entry: { status: string; pinned: boolean; section: string; title?: string; content: string } }).entry
    assert.equal(updatedEntry.status, 'archived')
    assert.equal(updatedEntry.pinned, true)
    assert.equal(updatedEntry.section, 'actions')
    assert.equal(updatedEntry.title, '已更新')
    assert.equal(updatedEntry.content, '新的结论')
    const active = await callRoute(handler, { url: '/api/dsh-memoir/project?path=' + encodeURIComponent(ws.cwd) })
    assert.deepEqual((active.envelope.value as { project: { entries: unknown[] } }).project.entries, [])
    const archived = await callRoute(handler, { url: '/api/dsh-memoir/project?path=' + encodeURIComponent(ws.cwd) + '&status=archived' })
    assert.equal((archived.envelope.value as { project: { entries: Array<{ id: string }> } }).project.entries[0]?.id, entry.id)
  } finally {
    ws.cleanup()
  }
})

test('unknown routes 404 and wrong methods 405', async () => {
  const handler = makeRoutes(new MemoirStore(makeTempStorePath()))[0]!.handler
  const notFound = await callRoute(handler, { url: '/api/dsh-memoir/bogus' })
  assert.equal(notFound.status, 404)
  const method = await callRoute(handler, { method: 'PUT', url: '/api/dsh-memoir/entries', headers: JSON_HEADERS, body: '{}' })
  assert.equal(method.status, 405)
})

test('GET search returns RetrievalEngine-ranked results', async () => {
  const ws = makeTempWorkspace()
  try {
    const store = new MemoirStore(makeTempStorePath())
    store.record(ws.cwd, { section: 'work', content: 'cache 普通记录' })
    store.record(ws.cwd, { section: 'lessons', title: 'cache 失效策略', content: '按 epoch 失效 query cache' })
    const engine = new RetrievalEngine(store)
    const seen: string[] = []
    const handler = makeRoutes(store, undefined, engine, undefined, undefined, (path) => seen.push(path))[0]!.handler
    const { status, envelope } = await callRoute(handler, {
      url: '/api/dsh-memoir/search?scope=project&path=' + encodeURIComponent(ws.cwd) + '&query=' + encodeURIComponent('cache') + '&limit=8',
    })
    assert.equal(status, 200)
    const results = (envelope.value as { results: Array<{ entry: { title?: string }; projectPath: string; score: number }> }).results
    assert.equal(results.length, 2)
    assert.equal(results[0]?.entry.title, 'cache 失效策略', 'title boost ranks first')
    assert.ok((results[0]?.score ?? 0) >= (results[1]?.score ?? 0), 'scores descending')
    assert.equal(results[0]?.projectPath, ws.cwd)
    assert.deepEqual(seen, [], 'GET search must not authorize the browser-supplied path')
    // Without an engine the endpoint is a 404.
    const plain = makeRoutes(store)[0]!.handler
    const missing = await callRoute(plain, { url: '/api/dsh-memoir/search?query=x' })
    assert.equal(missing.status, 404)
  } finally {
    ws.cleanup()
  }
})

test('GET on an arbitrary path does not grant later POST authorization', async () => {
  const store = new MemoirStore(makeTempStorePath())
  const seen = new Set<string>()
  const handler = makeRoutes(store, undefined, undefined, undefined, (path) => seen.has(path), (path) => seen.add(path))[0]!.handler
  const path = 'C:\\untrusted'
  const read = await callRoute(handler, { url: '/api/dsh-memoir/project?path=' + encodeURIComponent(path) })
  assert.equal(read.status, 200)
  const write = await callRoute(handler, {
    method: 'POST',
    url: '/api/dsh-memoir/entries',
    headers: JSON_HEADERS,
    body: JSON.stringify({ path, section: 'work', content: 'must reject' }),
  })
  assert.equal(write.status, 403)
})

test('GET hot-memory returns the inspector preview', async () => {
  const ws = makeTempWorkspace()
  try {
    const store = new MemoirStore(makeTempStorePath())
    store.record(ws.cwd, { section: 'actions', content: '发布前跑测试' })
    const preview = { text: '[Project memory]\nActions:\n- 发布前跑测试', selected: store.entries(ws.cwd), total: 1, estimatedTokens: 20 }
    const handler = makeRoutes(store, undefined, undefined, (path) => (path === ws.cwd ? preview : null))[0]!.handler
    const { status, envelope } = await callRoute(handler, { url: '/api/dsh-memoir/hot-memory?path=' + encodeURIComponent(ws.cwd) })
    assert.equal(status, 200)
    const value = (envelope.value as { hotMemory: { text: string; total: number } | null }).hotMemory
    assert.equal(value?.total, 1)
    assert.ok((value?.text ?? '').includes('发布前跑测试'))
    const plain = makeRoutes(store)[0]!.handler
    const missing = await callRoute(plain, { url: '/api/dsh-memoir/hot-memory?path=' + encodeURIComponent(ws.cwd) })
    assert.equal(missing.status, 404, 'provider absent → 404')
  } finally {
    ws.cleanup()
  }
})

test('panel writes outside the allowed workspace set are rejected', async () => {
  const ws = makeTempWorkspace()
  try {
    const store = new MemoirStore(makeTempStorePath())
    const allowed = (path: string) => path === ws.cwd
    const handler = makeRoutes(store, undefined, undefined, undefined, allowed)[0]!.handler
    // A browser-supplied absolute path is not authorization.
    const rejected = await callRoute(handler, {
      method: 'POST',
      url: '/api/dsh-memoir/entries',
      headers: JSON_HEADERS,
      body: JSON.stringify({ path: 'C:\\evil', section: 'work', content: 'x' }),
    })
    assert.equal(rejected.status, 403)
    assert.equal(rejected.envelope.error?.code, 'forbidden')
    const accepted = await callRoute(handler, {
      method: 'POST',
      url: '/api/dsh-memoir/entries',
      headers: JSON_HEADERS,
      body: JSON.stringify({ path: ws.cwd, section: 'work', content: 'x' }),
    })
    assert.equal(accepted.status, 200)
    // DELETE is gated the same way.
    const deleteRejected = await callRoute(handler, {
      method: 'DELETE',
      url: '/api/dsh-memoir/entries',
      headers: JSON_HEADERS,
      body: JSON.stringify({ path: 'C:\\evil', id: 'e1' }),
    })
    assert.equal(deleteRejected.status, 403)
    // Without a guard the legacy behavior is preserved (embedded use).
    const open = makeRoutes(store)[0]!.handler
    const legacy = await callRoute(open, {
      method: 'POST',
      url: '/api/dsh-memoir/entries',
      headers: JSON_HEADERS,
      body: JSON.stringify({ path: ws.cwd, section: 'work', content: 'x' }),
    })
    assert.equal(legacy.status, 200)
  } finally {
    ws.cleanup()
  }
})

test('GET diagnostics reports cache stats and hot-memory selection', async () => {
  const ws = makeTempWorkspace()
  try {
    const store = new MemoirStore(makeTempStorePath())
    store.record(ws.cwd, { section: 'lessons', content: '先备份' })
    let seenPath: string | undefined
    const handler = makeRoutes(store, (path) => {
      seenPath = path
      return {
        storeRevision: store.stats().revision,
        snapshotEpoch: store.stats().epoch,
        cache: store.stats(),
        snapshotCount: 3,
        snapshotMax: 128,
        hotMemory: { selected: 1, total: 1, estimatedTokens: 42 },
        retrieval: {
          index: { docs: 1, terms: 2, epoch: store.stats().epoch },
          cache: { hits: 1, misses: 0, evictions: 0, hitRate: 1, size: 1, capacity: 128 },
          lastQuery: { query: 'q', latencyMs: 0.1, candidates: 1, returned: 1, at: 1 },
        },
        snapshot: { hash: 'abc123', createdAt: 1, storeRevision: 1 },
        config: { language: 'zh' as const, announceToAgent: true, autoDistill: true, autoDistillEvery: 1, autoDistillCooldownMin: 0, autoDistillMinTools: 1, hotMemoryTokens: 900, hotMemoryMaxTokens: 1200, readDefaultLimit: 8, readMaxLimit: 30, sessionSnapshotMax: 128, queryCacheSize: 128 },
      }
    })[0]!.handler
    const { status, envelope } = await callRoute(handler, { url: '/api/dsh-memoir/diagnostics?path=' + encodeURIComponent(ws.cwd) })
    assert.equal(status, 200)
    const value = (envelope.value as { cache: { hitRate: number }; hotMemory: { selected: number; estimatedTokens: number }; snapshotCount: number })
    assert.equal(value.hotMemory.selected, 1)
    assert.equal(value.hotMemory.estimatedTokens, 42)
    assert.equal(value.snapshotCount, 3)
    assert.ok(value.cache.hitRate >= 0)
    assert.equal(seenPath, ws.cwd)
    // Without a provider the route is a 404.
    const plain = makeRoutes(store)[0]!.handler
    const missing = await callRoute(plain, { url: '/api/dsh-memoir/diagnostics' })
    assert.equal(missing.status, 404)
  } finally {
    ws.cleanup()
  }
})

