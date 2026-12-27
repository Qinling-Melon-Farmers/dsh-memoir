import { test } from 'node:test'
import assert from 'node:assert/strict'
import { mkdtemp, readFile, writeFile, rm } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'

test('Unsupported historical repair fails closed without changing source bytes', {
  skip: !(process.env.DSH_COMPAT_SWAP?.startsWith('0.4.0-') === true || process.env.DSH_COMPAT_SWAP === '0.2.3-alpha.3' || process.env.DSH_COMPAT_SWAP?.startsWith('0.3.0-') === true),
}, async () => {
  const script = new URL('../scripts/repair-session-receipts.mjs', import.meta.url).href
  const { repairSessionReceipts } = await import(script)
  const dir = await mkdtemp(join(tmpdir(), 'memoir-unsupported-'))
  const path = join(dir, 'session.v4.jsonl')
  const raw = '{"type":"dsh-memoir/written","data":{"turn":1}}\n'
  try {
    await writeFile(path, raw)
    await assert.rejects(repairSessionReceipts(path, { apply: true, hostStopped: true }), { code: 'DSH_UNSUPPORTED' })
    assert.equal(await readFile(path, 'utf8'), raw)
  } finally { await rm(dir, { recursive: true, force: true }) }
})
