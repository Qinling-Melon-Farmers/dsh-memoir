import { test } from 'node:test'
import assert from 'node:assert/strict'
import { join } from 'node:path'
import { readFileSync } from 'node:fs'
import { MemoirStore, entryRevision, StaleEntry } from '../lib/store.js'
import { memoirReadTool } from '../lib/tools.js'
import { makeRoutes } from '../lib/routes.js'
import { RetrievalEngine } from '../lib/retrieval.js'
import { callRoute, makeTempWorkspace, makeExec } from './helpers.ts'

const record = { section: 'actions' as const, title: 'Release policy', content: 'Production releases must use signed build artifacts.' }
function fixture() {
  const ws = makeTempWorkspace()
  const store = new MemoirStore(join(ws.cwd, 'memoir.json'))
  const handler = makeRoutes(store, undefined, new RetrievalEngine(store), undefined, path => path === ws.cwd)[0]!.handler
  const write = (method: string, body: object) => callRoute(handler, { method, url: '/api/dsh-memoir/entries',
    headers: { 'content-type': 'application/json' }, body: JSON.stringify({ path: ws.cwd, ...body }) })
  return { ...ws, store, handler, write }
}

test('ID reads are active, project-only, bounded and versioned', async () => {
  const { store, cwd, cleanup } = fixture()
  try {
    const a = store.record(cwd, record)
    const read = memoirReadTool(store)
    const lookup = async (path: string) => await read.execute({ id: a.id, detail: 'full' }, makeExec(path)) as { text: string }
    assert.ok((await lookup(cwd)).text.includes(entryRevision(a)))
    assert.ok((await lookup(cwd)).text.includes(a.id))
    assert.ok(!(await lookup(join(cwd, 'other'))).text.includes(record.content))
    await assert.rejects(async () => read.execute({ id: a.id, scope: 'all' }, makeExec(cwd)))
    store.update(cwd, a.id, { status: 'archived' })
    assert.ok(!(await lookup(cwd)).text.includes(record.content))
  } finally { cleanup() }
})

test('health is read-only and replacement rechecks both revisions under lock', async () => {
  const { store, handler, write, cwd, cleanup } = fixture()
  try {
    const a = store.record(cwd, record)
    const b = store.record(cwd, record)
    const inspect = (path: string) => callRoute(handler, { url: '/api/dsh-memoir/health?path=' + encodeURIComponent(path) })
    const before = readFileSync(store.path)
    assert.equal((await inspect('relative')).status, 400)
    assert.equal((await inspect(join(cwd, 'other'))).status, 403)
    const report = await inspect(cwd)
    assert.equal(report.status, 200)
    const data = report.envelope.value as { items: unknown[]; entries: { revision: string }[] }
    assert.ok(data.items.length && data.entries.every(row => row.revision))
    assert.deepEqual(readFileSync(store.path), before)
    const replace = { id: a.id, expectedRevision: entryRevision(a), supersedes: [b.id], targetRevisions: { [b.id]: entryRevision(b) } }
    const other = new MemoirStore(store.path)
    const changed = other.update(cwd, b.id, { pinned: true })!
    const snapshot = readFileSync(store.path)
    assert.equal((await write('PATCH', replace)).status, 409)
    assert.deepEqual(readFileSync(store.path), snapshot)
    replace.targetRevisions[b.id] = entryRevision(changed)
    assert.equal((await write('PATCH', replace)).status, 200)
    assert.equal(store.maintenance.superseded, 1)
    assert.equal(store.maintenance.staleRejected, 1)
    const c = store.record(cwd, record)
    store.update(cwd, a.id, { supersedes: [b.id, c.id] }, { targetRevisions: { [c.id]: entryRevision(c) } })
    assert.equal(store.maintenance.superseded, 2)
    store.update(cwd, b.id, { status: 'active' })
    assert.throws(() => store.update(cwd, b.id, { supersedes: [a.id] }), StaleEntry)
    assert.throws(() => store.update(cwd, a.id, { supersedes: [a.id] }), StaleEntry)
    assert.throws(() => store.record(cwd, { ...record, supersedes: [c.id] }), StaleEntry)
  } finally { cleanup() }
})

test('a stale preflight cannot overwrite a concurrent change even after a refresh', async () => {
  const { store, write, cwd, cleanup } = fixture()
  try {
    const a = store.record(cwd, record)
    const pending = await write('POST', record)
    const initial = (pending.envelope.value as { candidates: { revision: string }[] }).candidates[0]!.revision
    assert.equal(initial, entryRevision(a))
    const updated = new MemoirStore(store.path).update(cwd, a.id, { importance: 5 })!
    const confirm = (revision: string) => write('POST', { ...record, targetId: a.id, resolution: 'update', expectedRevision: revision })
    await write('POST', record)
    assert.equal((await confirm(initial)).status, 409)
    assert.equal(store.maintenance.updated, 0)
    assert.equal((await confirm(entryRevision(updated))).status, 200)
    assert.equal(store.entries(cwd).length, 1)
    assert.equal(store.maintenance.updated, 1)
    assert.equal(store.maintenance.unresolved, 2)
  } finally { cleanup() }
})
