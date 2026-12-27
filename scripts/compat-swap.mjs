#!/usr/bin/env node
/**
 * Swap every @deepseek-ai/dsh-* devDependency to one SDK version so that
 * typecheck and the test suite exercise that baseline:
 *
 *   node scripts/compat-swap.mjs 0.2.1-rc.5
 *   DSH_COMPAT_SWAP=0.2.1-rc.5 pnpm install --no-frozen-lockfile && pnpm test
 *
 * The caller must run `pnpm install --no-frozen-lockfile` afterwards and is
 * responsible for exporting DSH_COMPAT_SWAP=<version> so the baseline-pinning
 * tests skip themselves (they guard release builds, not matrix probes).
 * `restore` reads the devDependencies back from the committed manifest.
 */
import { execFileSync } from 'node:child_process'
import { readFileSync, writeFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import { dirname, join } from 'node:path'

const root = join(dirname(fileURLToPath(import.meta.url)), '..')
const manifestPath = join(root, 'package.json')
const target = process.argv[2]

if (target === undefined || (target !== 'restore' && !/^[0-9]+\.[0-9]+\.[0-9]+-[0-9A-Za-z.-]+$/.test(target))) {
  console.error('usage: node scripts/compat-swap.mjs <sdk-version|restore>')
  process.exit(1)
}

const manifest = JSON.parse(readFileSync(manifestPath, 'utf8'))

if (target === 'restore') {
  const committed = JSON.parse(execFileSync('git', ['show', 'HEAD:package.json'], { cwd: root, encoding: 'utf8' }))
  for (const [name, version] of Object.entries(committed.devDependencies)) {
    if (name.startsWith('@deepseek-ai/')) manifest.devDependencies[name] = version
  }
  for (const name of Object.keys(manifest.devDependencies)) {
    if (name.startsWith('@deepseek-ai/') && !(name in committed.devDependencies)) delete manifest.devDependencies[name]
  }
  manifest.devDependencies.zod = committed.devDependencies.zod
} else {
  for (const name of Object.keys(manifest.devDependencies)) {
    if (name.startsWith('@deepseek-ai/dsh-')) manifest.devDependencies[name] = target
  }
  // The executor was split out with the 0.2.2 SDK. Older fixtures use the
  // executor built into AgentLoop and must not install an incompatible peer tree.
  const [, major, minor, patch] = /^(\d+)\.(\d+)\.(\d+)/.exec(target)
  const usesSessionStore = target.startsWith('0.3.0-') || target.startsWith('0.4.0-')
  const modern = Number(major) > 0 || Number(minor) > 2 || (Number(minor) === 2 && Number(patch) >= 2)
  manifest.devDependencies['@deepseek-ai/cordis'] = modern ? '~4.1.0' : '~4.0.5'
  // Projection's schema types follow the SDK's pinned Zod version.
  manifest.devDependencies.zod = /^0\.2\.2-rc\.(?:[2-9]|\d{2,})$/.test(target) || /^0\.2\.3-/.test(target) || usesSessionStore ? '4.6.6' : '4.4.3'
  manifest.devDependencies['@deepseek-ai/cordis-plugin-include'] = modern ? '~1.1.0' : '~1.0.10'
  manifest.devDependencies['@deepseek-ai/cordis-plugin-loader'] = modern ? '~1.1.0' : '~1.0.6'
  manifest.devDependencies['@deepseek-ai/cordis-plugin-group'] = modern ? '~1.1.0' : '~1.0.5'
  manifest.devDependencies['@deepseek-ai/schemastery'] = modern ? '~3.19.0' : '~3.18.5'
  // dsh-error was first published in rc.2.
  if (target === '0.2.2-rc.1' || !modern) delete manifest.devDependencies['@deepseek-ai/dsh-error']
  if (modern) manifest.devDependencies['@deepseek-ai/dsh-tool-executor-native'] = target
  else delete manifest.devDependencies['@deepseek-ai/dsh-tool-executor-native']
  delete manifest.devDependencies['@deepseek-ai/dsh-tool-registry-native']
  delete manifest.devDependencies['@deepseek-ai/dsh-session-persistence-sqlite']
  if (target === '0.2.3-alpha.3' || usesSessionStore) {
    manifest.devDependencies['@deepseek-ai/cordis'] = '~4.2.0-alpha.2'
    for (const name of ['include', 'loader', 'group']) manifest.devDependencies[`@deepseek-ai/cordis-plugin-${name}`] = '~1.2.0-alpha.2'
    manifest.devDependencies['@deepseek-ai/schemastery'] = '~3.20.0-alpha.2'
    delete manifest.devDependencies['@deepseek-ai/dsh-tool-executor-native']
    manifest.devDependencies['@deepseek-ai/dsh-tool-registry-native'] = target
    manifest.devDependencies['@deepseek-ai/dsh-session-persistence-sqlite'] = target
    if (usesSessionStore) {
      for (const name of ['session-store', 'session-data', 'session-data-persisted']) manifest.devDependencies['@deepseek-ai/dsh-' + name] = target
      manifest.devDependencies.zod = '4.6.6'
      if (target.startsWith('0.4.0-')) {
        // Do not let pnpm reuse automatically installed peers from the baseline lock.
        for (const name of ['subprocess', 'sandbox-policy', 'host-plugin-inventory', 'http-proxy']) manifest.devDependencies['@deepseek-ai/dsh-' + name] = target
        const rc = target.startsWith('0.4.0-rc.')
        manifest.devDependencies['@deepseek-ai/cordis'] = rc ? '~4.3.0' : '4.2.2-alpha.3'
        for (const name of ['include', 'loader', 'group']) manifest.devDependencies['@deepseek-ai/cordis-plugin-' + name] = rc ? '~1.3.0' : '1.2.2-alpha.3'
        manifest.devDependencies['@deepseek-ai/schemastery'] = rc ? '~3.21.0' : '3.20.2-alpha.3'
      } else {
        for (const [name, range] of Object.entries(manifest.devDependencies)) {
          if (name.startsWith('@deepseek-ai/')) manifest.devDependencies[name] = range.replace('-alpha.2', '')
        }
      }
    }
  }
}

writeFileSync(manifestPath, JSON.stringify(manifest, null, 2) + '\n')
const applied = target === 'restore' ? 'committed manifest' : target
console.log(`devDependencies @deepseek-ai/dsh-* -> ${applied}; run pnpm install --no-frozen-lockfile next.`)
