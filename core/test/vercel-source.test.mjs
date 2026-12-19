import assert from 'node:assert/strict'
import test from 'node:test'
import { vercelSource } from '../src/sandbox/providers/vercel-source.ts'

const image = 'ghcr.io/rinkitadhana/lunal/sandbox'
const digest = '@sha256:' + 'a'.repeat(64)
for (const template of [undefined, '', image, image + ':latest', image + digest, image + ':beta' + digest, ' ' + image + ':v2 ']) {
  test(`Vercel uses node24 for ${template}`, () => {
    assert.deepEqual(vercelSource(template), { runtime: 'node24' })
  })
}
test('explicit runtimes, custom images and snapshots retain their source', () => {
  assert.deepEqual(vercelSource('python3.13'), { runtime: 'python3.13' })
  const custom = image + '-custom:latest'
  assert.deepEqual(vercelSource(custom), { image: custom })
  assert.deepEqual(vercelSource(image, 'snap'), { source: { type: 'snapshot', snapshotId: 'snap' } })
})
