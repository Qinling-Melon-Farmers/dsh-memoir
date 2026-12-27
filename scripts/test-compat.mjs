import { readdirSync } from 'node:fs'
import { spawnSync } from 'node:child_process'

// Runtime compatibility and destructive historical repair have separate gates.
// alpha.3 and 0.3 RCs are not on the JSONL repair allowlist. Test its explicit refusal,
// while all reviewed SDKs still run the complete positive repair suite.
const unsupportedRepair = (process.env.DSH_COMPAT_SWAP?.startsWith('0.4.0-') === true || process.env.DSH_COMPAT_SWAP === '0.2.3-alpha.3' || process.env.DSH_COMPAT_SWAP?.startsWith('0.3.0-') === true)
const files = readdirSync('test').filter(name => name.endsWith('.test.ts')
  && (!unsupportedRepair || name !== 'session-repair.test.ts')).map(name => `test/${name}`)
if (unsupportedRepair) console.log('Unreviewed repair backend: positive legacy repair tests excluded; unsupported-backend refusal remains required.')
const result = spawnSync(process.execPath, ['--test', ...files], { stdio: 'inherit' })
if (result.error) throw result.error
process.exitCode = result.status ?? 1
