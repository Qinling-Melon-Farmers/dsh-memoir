import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..')
// compat-swap probes compile other SDK baselines; only release runs pin devDeps.
const swapProbe = process.env.DSH_COMPAT_SWAP !== undefined
const clientSource = readFileSync(join(ROOT, 'src', 'client', 'index.tsx'), 'utf8')
const packageJson = JSON.parse(readFileSync(join(ROOT, 'package.json'), 'utf8')) as {
  version: string
  dsh?: {
    engines?: { dsh?: string }
    client?: { inject?: string[] }
  }
  peerDependencies?: Record<string, string>
  devDependencies?: Record<string, string>
  dependencies?: Record<string, string>
}

test('development retains existing prereleases and admits the tested 0.2.3 alpha and 0.3 RC', { skip: swapProbe && 'non-baseline compat probe' }, () => {
  assert.equal(packageJson.version, '0.11.2')
  const range = '>=0.2.0-rc.1 <0.3.0-0 || >=0.2.1-alpha.1 <0.2.1 || >=0.2.2-rc.1 <0.2.2 || 0.2.3-alpha.3 || >=0.3.0-rc.1 <0.3.1-0 || 0.4.0-alpha.1 || >=0.4.0-rc.1 <0.4.1-0'
  assert.equal(packageJson.dsh?.engines?.dsh, range)
  assert.equal(packageJson.peerDependencies?.['@deepseek-ai/dsh-llm'], range)
  assert.equal(packageJson.peerDependencies?.['@deepseek-ai/dsh-tools'], range)
  assert.equal(packageJson.dependencies, undefined, 'the published package keeps zero bundled runtime dependencies')
})

test('v0.11.2 injects native client providers and pins the 0.2.2-rc.3 baseline', { skip: swapProbe && 'non-baseline compat probe' }, () => {
  assert.deepEqual(packageJson.dsh?.client?.inject, [
    '@deepseek-ai/dsh-api-session-controller',
    '@deepseek-ai/dsh-client-ui-renderer',
    '@deepseek-ai/dsh-client-ui-session',
    '@deepseek-ai/dsh-client-ui-conversation',
    '@deepseek-ai/dsh-client-ui-workspace',
    '@deepseek-ai/dsh-client-ui-sidebar-right',
    '@deepseek-ai/dsh-client-ui-settings-general',
  ])
  assert.equal(packageJson.devDependencies?.['@deepseek-ai/dsh-client-runtime'], undefined)
  assert.equal(packageJson.devDependencies?.['@deepseek-ai/dsh-client-ui-slots'], '0.2.2-rc.3')
  for (const [name, version] of Object.entries(packageJson.devDependencies ?? {})) {
    if (name.startsWith('@deepseek-ai/dsh-') && version.includes('rc')) {
      assert.equal(version, '0.2.2-rc.3', `${name} must compile against the current rc baseline`)
    }
  }
})

test('native client adapter source uses official 0.2.2-rc.1 contracts', () => {
  assert.match(clientSource, /import type \{ ConvViewProps \} from '@deepseek-ai\/dsh-client-ui-conversation\/client'/)
  assert.match(clientSource, /PropsRuntime<'settings\.section'>/)
  assert.match(clientSource, /SessionListState/)
  assert.match(clientSource, /data-conversation-composer-overlay/)
  assert.ok(!clientSource.includes('interface NativeSlotsLike'))
  assert.ok(!clientSource.includes('as unknown as'))
})
