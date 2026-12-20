import { describe, expect, test } from 'vitest'
import { vercelSource } from '../src/sandbox/providers/vercel-source.ts'

const image = 'ghcr.io/rinkitadhana/lunal/sandbox'
const digest = '@sha256:' + 'a'.repeat(64)

describe('vercelSource', () => {
  test.each([undefined, '', image, image + ':latest', image + digest, image + ':beta' + digest, ' ' + image + ':v2 '])(
    'uses node24 for %j',
    (template) => {
      expect(vercelSource(template)).toEqual({ runtime: 'node24' })
    },
  )

  test('keeps explicit runtimes, custom images and snapshots', () => {
    expect(vercelSource('python3.13')).toEqual({ runtime: 'python3.13' })
    const custom = image + '-custom:latest'
    expect(vercelSource(custom)).toEqual({ image: custom })
    expect(vercelSource(image, 'snap')).toEqual({ source: { type: 'snapshot', snapshotId: 'snap' } })
  })
})
