import { test } from 'node:test'
import assert from 'node:assert/strict'
import { execFile } from 'node:child_process'
import { promisify } from 'node:util'
import { readFileSync, writeFileSync, rmSync } from 'node:fs'
import { MemoirSettingsStore, DEFAULT_MEMOIR_SETTINGS, SettingsConflictError } from '../lib/settings.js'
import { makeTempStorePath } from './helpers.ts'

const run = promisify(execFile)
test('two real processes merge sparse settings under the same file lock', async () => {
  const path = makeTempStorePath()
  const module = new URL('../lib/settings.js', import.meta.url).href
  const code = `import {MemoirSettingsStore,DEFAULT_MEMOIR_SETTINGS} from ${JSON.stringify(module)};
    const s = new MemoirSettingsStore(DEFAULT_MEMOIR_SETTINGS,process.argv[1]);
    for(let i=1;i<=8;i++) s.update({[process.argv[2]]:i});`
  try {
    await Promise.all(['autoDistillEvery', 'autoDistillMinTools'].map(key =>
      run(process.execPath, ['--input-type=module', '-e', code, path, key])))
    const state = new MemoirSettingsStore(DEFAULT_MEMOIR_SETTINGS, path).get()
    assert.equal(state.settings.autoDistillEvery, 8)
    assert.equal(state.settings.autoDistillMinTools, 8)
  } finally { rmSync(path, { force: true }) }
})

test('stale save/reset conflict; external update/reset refresh live subscribers', () => {
  const path = makeTempStorePath()
  const a = new MemoirSettingsStore(DEFAULT_MEMOIR_SETTINGS, path)
  const b = new MemoirSettingsStore(DEFAULT_MEMOIR_SETTINGS, path)
  try {
    const baseline = a.get()
    let changes = 0
    a.subscribe(() => { changes++; a.get() }) // reentrant read must not loop
    const saved = b.update({ autoDistillEvery: 7 })
    assert.equal(a.get().settings.autoDistillEvery, 7)
    assert.equal(changes, 1)
    assert.throws(() => a.update({ autoDistillEvery: 9 }, baseline.revision), SettingsConflictError)
    assert.throws(() => a.reset(baseline.revision), SettingsConflictError)
    assert.equal(b.get().settings.autoDistillEvery, 7)
    a.update({ autoDistillMinTools: 2 }, saved.revision)
    assert.equal(b.get().settings.autoDistillEvery, 7)
    b.reset()
    assert.deepEqual(a.get().settings, DEFAULT_MEMOIR_SETTINGS)
    assert.equal(a.get().source, 'profile')
  } finally { rmSync(path, { force: true }) }
})

test('malformed and future settings never get overwritten by save or reset', () => {
  const path = makeTempStorePath()
  try {
    for (const raw of ['{broken', '{"version":999,"private":"preserve"}', 'null']) {
      writeFileSync(path, raw)
      const store = new MemoirSettingsStore(DEFAULT_MEMOIR_SETTINGS, path)
      assert.deepEqual(store.get().settings, DEFAULT_MEMOIR_SETTINGS)
      assert.throws(() => store.update({ autoDistillEvery: 2 }), /保留原件/)
      assert.throws(() => store.reset(), /保留原件/)
      assert.equal(readFileSync(path, 'utf8'), raw)
    }
  } finally { rmSync(path, { force: true }) }
})
