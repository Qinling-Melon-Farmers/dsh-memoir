import { test } from 'node:test'
import { fileURLToPath } from 'node:url'
// @ts-expect-error The benchmark is a runtime JavaScript module.
import { evaluate } from '../bench/similarity-quality.mjs'

test('synthetic similarity quality gate', async () => {
  await evaluate(fileURLToPath(new URL('../lib/similarity.js', import.meta.url)))
})
