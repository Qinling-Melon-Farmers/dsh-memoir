import { test } from 'node:test'
import assert from 'node:assert/strict'
import { RetrievalEngine } from '../lib/retrieval.js'
import { findRelatedMemories, findSimilarMemories, inspectProjectHealth } from '../lib/similarity.js'

const now = 200 * 86400000
const a = { id: 'a', section: 'note' as const, title: 'cache limit', content: 'Set cache limit to 64.', time: 1 }
const b = { id: 'b', section: 'note' as const, title: 'cache limit', content: 'Set cache limit to 128.', time: now, updatedAt: now }
const c = { id: 'c', section: 'note' as const, title: 'cache limit', content: 'Document cache limit ownership.', time: now }
const hidden = { ...a, id: 'hidden', status: 'archived' as const }
const foreign = { ...a, id: 'foreign' }
const projects = { local: { path: '/local', entries: [a, b, c, hidden] }, foreign: { path: '/foreign', entries: [foreign] } }
const store = { stats: () => ({ epoch: 1 }), load: () => ({ projects }), entries: (cwd: string) => cwd === '/local' ? projects.local.entries : projects.foreign.entries }

test('related suggestions and project health stay read only and scoped', () => {
  const retrieval = new RetrievalEngine(store as never)
  const payload = { section: 'note' as const, title: c.title, content: c.content }
  assert.equal(findSimilarMemories(retrieval, '/local', payload).some(x => x.entry.id === 'a'), false)
  assert.ok(findRelatedMemories(retrieval, '/local', payload).some(x => x.entry.id === 'a'))
  assert.ok(findRelatedMemories(retrieval, '/local', payload).every(x => x.kind === 'related'))
  assert.ok(findSimilarMemories(retrieval, '/local', payload).every(x => x.entry.id !== 'foreign'))
  const before = JSON.stringify(projects)
  const findings = inspectProjectHealth(retrieval, '/local', projects.local.entries, now)
  assert.equal(JSON.stringify(projects), before)
  assert.equal(findings.filter(x => x.kind === 'conflict' && [x.id, x.otherId].includes('a') && [x.id, x.otherId].includes('b')).length, 1)
  assert.ok(findings.some(x => x.kind === 'stale' && x.id === 'a'))
  assert.ok(!findings.some(x => x.id === 'b' && x.kind === 'stale'))
  assert.ok(!findings.some(x => x.id === 'hidden' || x.otherId === 'hidden' || x.otherId === 'foreign'))
})
