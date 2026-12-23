import type { AddressInfo } from 'node:net'
import { beforeAll, expect, test, vi } from 'vitest'

vi.mock('../src/lib/prisma.ts', () => ({ prisma: {} }))
vi.mock('../src/services/daemon-gateway.ts', () => ({
  callDaemon: vi.fn(),
  daemonStatus: vi.fn(),
  followDaemon: vi.fn(),
  notifyDaemon: vi.fn(),
  onDaemonEvent: vi.fn(),
}))
vi.mock('../src/services/daemon-service.ts', () => ({ ensureDaemon: vi.fn() }))
vi.mock('../src/services/sandbox-service.ts', () => ({ sandboxToucher: vi.fn(), withSandboxAwake: vi.fn() }))

const { previewOrigin } = await import('../src/lib/preview-url.ts')
const { previewSignature } = await import('../src/lib/crypto.ts')
const { reachablePreview, servePreviewAt } = await import('../src/services/preview-lan.ts')

const link = previewOrigin('abcdefgh12', 3000)
const signature = previewSignature('abcdefgh12', 3000)
let base = ''
beforeAll(async () => {
  const server = await servePreviewAt(new URL(link).host, '127.0.0.1')
  base = `http://127.0.0.1:${(server.address() as AddressInfo).port}`
})
const get = (path: string, cookie?: string) => fetch(`${base}${path}`, { redirect: 'manual', headers: cookie ? { cookie } : {} })

test('a preview on the network opens only with its link', async () => {
  // Our own script, which the gateway serves without a sandbox.
  expect((await get('/__lunal/tab.js')).status).toBe(403)
  expect((await get(`/__lunal/open/${'0'.repeat(24)}/`)).status).toBe(403)
  const opened = await get(`/__lunal/open/${signature}/docs?q=1`)
  expect([opened.status, opened.headers.get('location')]).toEqual([302, '/docs?q=1'])
  const cookie = opened.headers.get('set-cookie')!.split(';')[0]!
  expect((await get('/__lunal/tab.js', cookie)).status).toBe(200)
})

test('its link never leads to another site', async () => {
  for (const path of ['//evil.example', '/\\evil.example'])
    expect((await get(`/__lunal/open/${signature}${path}`)).headers.get('location')).toBe('/evil.example')
})

test('only those who came over the network get such a link', async () => {
  const from = (hostname: string, localAddress: string) => reachablePreview({ hostname, socket: { localAddress } } as never, link)
  expect(await from('localhost', '127.0.0.1')).toBe(link)
  expect(await from('api.example.com', '192.168.1.5')).toBe(link)
  expect(await from('192.168.1.5', '::ffff:127.0.0.1')).toBe(link)
})
