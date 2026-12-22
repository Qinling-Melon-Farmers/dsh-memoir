/** Interaction test uses an isolated DOM and in-memory API, never a user profile. */
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { createRequire } from 'node:module'
import { build } from 'esbuild'
import { JSDOM } from 'jsdom'
import { act, createElement } from 'react'
import { createRoot } from 'react-dom/client'

const require = createRequire(import.meta.url)
test('health check is on demand, confirms one revision-guarded replacement, and refreshes on conflict', async () => {
  const bundle = await build({ stdin: { contents: "export { HealthPanel } from './src/client/health.tsx'; export { MemoirApiError } from './src/client/api.ts'", resolveDir: process.cwd(), loader: 'ts' }, bundle: true, platform: 'node', format: 'cjs', external: ['react'], write: false })
  const module = { exports: {} as any }
  new Function('require', 'module', 'exports', bundle.outputFiles[0].text)(require, module, module.exports)
  const { HealthPanel } = module.exports
  const dom = new JSDOM('<div id="root"></div>')
  const previous = { window: globalThis.window, document: globalThis.document, flag: (globalThis as any).IS_REACT_ACT_ENVIRONMENT }
  Object.assign(globalThis, { window: dom.window, document: dom.window.document, IS_REACT_ACT_ENVIRONMENT: true })
  const root = createRoot(dom.window.document.getElementById('root')!)
  let reads = 0; const updates: any[] = []
  const entries = [
    { id: 'a', revision: 'r1', section: 'note', content: 'first', time: 1 },
    { id: 'b', revision: 'r2', section: 'note', content: 'second', time: 2 },
  ]
  const api = { health: async () => { reads++; return { entries, items: [{ kind: 'duplicate', id: 'a', otherId: 'b', score: 1, reasons: ['exact-content'] }] } }, update: async (body: any) => { updates.push(body); return { updated: true } } }
  dom.window.confirm = () => true
  const click = async (label: string) => {
    const button = [...dom.window.document.querySelectorAll('button')].find(b => b.textContent === label)
    assert.ok(button, label)
    await act(async () => { button.click(); await new Promise(resolve => setImmediate(resolve)) })
  }
  try {
    await act(async () => root.render(createElement(HealthPanel, { api, cwd: 'project', t: (key: string) => key, onChanged: () => {} })))
    assert.equal(reads, 0)
    await click('health.run')
    assert.equal(reads, 1)
    await click('health.keepReplace')
    assert.deepEqual(updates[0], { path: 'project', id: 'a', expectedRevision: 'r1', supersedes: ['b'], targetRevisions: { b: 'r2' } })
    assert.equal(reads, 2)
    api.update = async () => { throw new module.exports.MemoirApiError('stale', 409) }
    await click('health.keepReplace')
    assert.equal(reads, 3)
    assert.match(dom.window.document.body.textContent ?? '', /health.conflict/)
  } finally {
    await act(async () => root.unmount())
    Object.assign(globalThis, { window: previous.window, document: previous.document, IS_REACT_ACT_ENVIRONMENT: previous.flag })
    dom.window.close()
  }
})
