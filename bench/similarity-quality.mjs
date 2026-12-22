import assert from 'node:assert/strict'
import { fileURLToPath, pathToFileURL } from 'node:url'
import { dirname, join } from 'node:path'

// Each row describes a different operational subject; transformations are
// labelled explicitly. This is synthetic lexical data, not model evaluation.
const subjects = [
  ['cache capacity', 'cache capacity', '64', '128'],
  ['retry limit', 'retry limit', '3', '5'],
  ['session timeout', 'session timeout', '30', '60'],
  ['worker count', 'worker count', '2', '4'],
  ['queue size', 'queue size', '100', '200'],
  ['port assignment', 'port assignment', '3000', '4000'],
  ['snapshot retention', 'snapshot retention', '7', '14'],
  ['batch size', 'batch size', '16', '32'],
  ['request deadline', 'request deadline', '10', '20'],
  ['log rotation', 'log rotation', '5', '10'],
  ['index refresh', 'index refresh', '15', '30'],
  ['memory budget', 'memory budget', '512', '1024'],
]
export const cases = subjects.flatMap(([title, field, old, next]) => [
  { title, old: `Set ${field} to ${old}.`, input: `Set ${field} to ${old}.`, expected: 'duplicate', label: 'exact' },
  { title, old: `Set ${field} to ${old}.`, input: `Set ${field} to ${next}.`, expected: 'conflict', label: 'update' },
  { title, old: `Enable ${field} for the service.`, input: `Do not enable ${field} for the service.`, expected: 'conflict', label: 'negation' },
  { title, old: `Set ${field} to ${old}.`, input: `When Windows set ${field} to ${next}.`, expected: 'none', label: 'different condition' },
  { title, old: `Set ${field} to ${old}.`, input: `Document ${field} and its ownership.`, expected: 'none', label: 'coexist' },
  { title, old: `Set ${field} to ${old}.`, input: `Water the garden tomorrow.`, expected: 'none', label: 'unrelated' },
])
cases.push(
  { title: '\u7f13\u5b58\u5bb9\u91cf', old: '\u67e5\u8be2\u7f13\u5b58\u5bb9\u91cf\u56fa\u5b9a\u4e3a 64\u3002', input: '\u67e5\u8be2\u7f13\u5b58\u5bb9\u91cf\u56fa\u5b9a\u4e3a 128\u3002', expected: 'conflict', label: 'Chinese update' },
  { title: '\u7f13\u5b58\u7b56\u7565', old: '\u542f\u7528\u67e5\u8be2\u7f13\u5b58\u3002', input: '\u4e0d\u542f\u7528\u67e5\u8be2\u7f13\u5b58\u3002', expected: 'conflict', label: 'Chinese negation' },
  { title: 'Storage path', old: 'Write records to src/host/store.ts.', input: 'Write records to src/client/store.ts.', expected: 'none', label: 'different paths' },
  { title: 'Storage path', old: 'Write records to src/host/store.ts.', input: 'Write records to src\\host\\store.ts.', expected: 'duplicate', label: 'path separators' },
  { title: 'API function', old: 'Use memoir_record to save the memory.', input: 'Use memoir_update to save the memory.', expected: 'none', label: 'different identifiers' },
  { title: 'Deployment', old: 'Use npm publish --access public.', input: 'Replace npm publish with pnpm publish.', expected: 'conflict', label: 'replacement' },
  { title: 'Deployment', old: 'Use npm publish for release.', input: 'Check release notes before deployment.', expected: 'none', label: 'related tasks' },
  { title: 'Caching', old: 'Enable caching on Linux.', input: 'Disable caching on Windows.', expected: 'none', label: 'platform condition' },
  { title: 'Review', old: 'Review the schema before release.', input: 'Review the schema before release.', expected: 'duplicate', label: 'skip existing' },
  { title: 'Feature flag', old: 'Enable the feature for staging.', input: 'Disable the feature for staging.', expected: 'conflict', label: 'polarity' },
  { title: 'Package version', old: 'Use runtime v1.2 for deployment.', input: 'Use runtime v2.0 for deployment.', expected: 'conflict', label: 'version' },
  { title: 'Cache policy', old: 'Use cache for query results.', input: 'Use caching for query results.', expected: 'duplicate', label: 'synonym' },
  { title: 'Retry policy', old: 'Retry the request on failure.', input: 'Repeat the request on failure.', expected: 'duplicate', label: 'synonym' },
  { title: 'Build', old: 'Build the client for production.', input: 'Build the server for production.', expected: 'none', label: 'ambiguous subject' },
  { title: 'Storage', old: 'Back up the database every day.', input: 'Restore the database after failure.', expected: 'none', label: 'coexisting operations' },
  { title: 'Deploy', old: 'Deploy service to staging.', input: 'Deploy service to production.', expected: 'none', label: 'different environment' },
)
export async function evaluate(modulePath) {
  const { findSimilarMemories } = await import(pathToFileURL(modulePath).href)
  const { RetrievalEngine } = await import(pathToFileURL(join(dirname(modulePath), 'retrieval.js')).href)
  let tp = 0, fp = 0, fn = 0, ctp = 0, cfp = 0, cfn = 0
  const errors = []
  for (const [i, row] of cases.entries()) {
    const entry = { id: String(i), section: 'note', title: row.title, content: row.old, time: 1 }
    const projects = { synthetic: { path: '/synthetic', entries: [entry] } }
    const store = { stats: () => ({ epoch: 1 }), load: () => ({ projects }), entries: () => [entry] }
    const retrieval = new RetrievalEngine(store)
    const result = findSimilarMemories(retrieval, '/synthetic', { section: 'note', title: row.title, content: row.input })[0]?.kind ?? 'none'
    const expected = row.expected !== 'none', found = result !== 'none'
    if (expected && found) tp++; else if (found) fp++; else if (expected) fn++
    if (row.expected === 'conflict' && result === 'conflict') ctp++
    else { if (result === 'conflict') cfp++; if (row.expected === 'conflict') cfn++ }
    if (result !== row.expected) errors.push({ i, label: row.label, expected: row.expected, result })
  }
  const ratio = (a, b) => b ? a / b : 0
  const report = { scenarios: cases.length, candidates: { tp, fp, fn, precision: ratio(tp, tp + fp), recall: ratio(tp, tp + fn) }, conflicts: { tp: ctp, fp: cfp, fn: cfn, precision: ratio(ctp, ctp + cfp), recall: ratio(ctp, ctp + cfn) }, errors }
  console.log(JSON.stringify(report, null, 2))
  assert.ok(report.candidates.precision >= 0.9, 'candidate precision')
  assert.ok(report.candidates.recall >= 0.8, 'candidate recall')
  return report
}
if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) await evaluate(process.argv[2] ?? fileURLToPath(new URL('../lib/similarity.js', import.meta.url)))
