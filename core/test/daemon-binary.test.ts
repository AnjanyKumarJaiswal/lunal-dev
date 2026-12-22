import { createServer } from 'node:http'
import express from 'express'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

const storage = vi.hoisted(() => new Map<string, unknown>())

vi.mock('../src/lib/r2.js', () => ({
  r2Enabled: true,
  getObject: async (key: string) => {
    const value = storage.get(key)
    if (value instanceof Error) throw value
    return storage.has(key) ? Response.json(value) : null
  },
  presignGet: async (key: string) => `https://download.test/${key}`,
}))
vi.mock('../src/lib/crypto.js', () => ({
  verifyDaemonToken: async (token: string) => (token === 'test' ? { status: 'RUNNING' } : null),
}))
vi.mock('../src/lib/prisma.js', () => ({ prisma: {} }))

const first = 'a'.repeat(40)
const next = 'b'.repeat(40)
const { DAEMON_TARGETS } = await import('../src/services/daemon-binary.js')
const sha256 = Object.fromEntries(DAEMON_TARGETS.map((target) => [target, '1'.repeat(64)]))

beforeEach(() => {
  storage.clear()
  vi.resetModules()
})
afterEach(() => vi.restoreAllMocks())

describe('daemon artifacts', () => {
  it('uses the original manifest until a versioned release is present', async () => {
    const { daemonManifest } = await import('../src/services/daemon-binary.js')
    storage.set('daemon/manifest.json', { build: first, sha256 })
    expect(await daemonManifest()).toEqual({ build: first, sha256, versioned: false })
  })

  it('keeps the versioned manifest on transient storage or validation errors after expiry', async () => {
    const { daemonManifest } = await import('../src/services/daemon-binary.js')
    const clock = vi.spyOn(Date, 'now').mockReturnValue(0)
    vi.spyOn(console, 'warn').mockImplementation(() => {})
    storage.set('daemon/manifest.json', { build: first, sha256 })
    storage.set('daemon/manifest-v2.json', { build: next, sha256 })
    expect(await daemonManifest()).toEqual({ build: next, sha256, versioned: true })
    clock.mockReturnValue(300_001)
    storage.set('daemon/manifest-v2.json', new Error('R2 unavailable'))
    expect(await daemonManifest()).toEqual({ build: next, sha256, versioned: true })
    storage.set('daemon/manifest-v2.json', { build: next, sha256: { 'linux-x64': 'invalid' } })
    expect(await daemonManifest()).toEqual({ build: next, sha256, versioned: true })
  })

  it('keeps the last legacy manifest when the versioned file is missing and the legacy read fails', async () => {
    const { daemonManifest } = await import('../src/services/daemon-binary.js')
    const clock = vi.spyOn(Date, 'now').mockReturnValue(0)
    vi.spyOn(console, 'warn').mockImplementation(() => {})
    storage.set('daemon/manifest.json', { build: first, sha256 })
    expect(await daemonManifest()).toEqual({ build: first, sha256, versioned: false })
    clock.mockReturnValue(300_001)
    storage.set('daemon/manifest.json', new Error('R2 unavailable'))
    expect(await daemonManifest()).toEqual({ build: first, sha256, versioned: false })
  })

  it('caches a missing versioned manifest and preserves the legacy manifest on a later R2 error', async () => {
    const { daemonManifest } = await import('../src/services/daemon-binary.js')
    const clock = vi.spyOn(Date, 'now').mockReturnValue(0)
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => {})
    const legacy = { build: first, sha256, versioned: false }
    storage.set('daemon/manifest.json', { build: first, sha256 })
    expect(await daemonManifest()).toEqual(legacy)

    storage.set('daemon/manifest-v2.json', new Error('R2 unavailable'))
    clock.mockReturnValue(100)
    expect(await daemonManifest()).toEqual(legacy)
    expect(warn).not.toHaveBeenCalled()

    clock.mockReturnValue(300_001)
    expect(await daemonManifest()).toEqual(legacy)
    expect(warn).toHaveBeenCalledOnce()
  })

  it('accepts an older versioned bundle with a subset of targets', async () => {
    const { daemonManifest } = await import('../src/services/daemon-binary.js')
    const partial = { 'linux-x64': sha256['linux-x64'] }
    storage.set('daemon/manifest-v2.json', { build: next, sha256: partial })
    expect(await daemonManifest()).toEqual({ build: next, sha256: partial, versioned: true })
  })

  it('serves a requested complete build after the current pointer moves', async () => {
    const { daemonBinaryRouter, daemonManifest } = await import('../src/services/daemon-binary.js')
    storage.set('daemon/manifest.json', { build: first, sha256 })
    storage.set('daemon/manifest-v2.json', { build: next, sha256 })
    storage.set(`daemon/${first}/manifest.json`, { build: first, sha256 })
    expect(await daemonManifest()).toEqual({ build: next, sha256, versioned: true })

    const app = express().use(daemonBinaryRouter)
    const server = createServer(app)
    await new Promise<void>((resolve) => server.listen(0, '127.0.0.1', resolve))
    try {
      const address = server.address()
      if (!address || typeof address === 'string') throw new Error('No test HTTP port.')
      const get = (path: string, token = 'test') =>
        fetch(`http://127.0.0.1:${address.port}/binary/${path}`, { headers: { Authorization: `Bearer ${token}` } })

      expect(await (await get(`${first}/linux-x64`)).text()).toBe(`https://download.test/daemon/${first}/lunal-daemon-linux-x64`)
      expect(await (await get('linux-x64')).text()).toBe('https://download.test/daemon/lunal-daemon-linux-x64')
      expect((await get(`${next}/linux-x64`)).status).toBe(404)
      expect((await get(`${first}/unsupported`)).status).toBe(404)
      expect((await get(`${first}/linux-x64`, 'invalid')).status).toBe(401)
    } finally {
      server.closeAllConnections()
      await new Promise<void>((resolve, reject) => server.close((error) => (error ? reject(error) : resolve())))
    }
  })
})
