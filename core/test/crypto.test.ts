import { afterEach, describe, expect, test, vi } from 'vitest'
import {
  daemonToken,
  decrypt,
  encrypt,
  previewSignature,
  signDesktopTicket,
  signState,
  verifyDaemonToken,
  verifyDesktopTicket,
  verifyState,
} from '../src/lib/crypto.ts'

afterEach(() => vi.useRealTimers())

describe('encrypt / decrypt', () => {
  test('round-trips under the same context', () => {
    const envelope = encrypt('sk-secret', 'user-1:e2b')
    expect(envelope.startsWith('v1.')).toBe(true)
    expect(envelope).not.toContain('sk-secret')
    expect(decrypt(envelope, 'user-1:e2b')).toBe('sk-secret')
  })

  test('uses a fresh IV each time', () => {
    expect(encrypt('same', 'ctx')).not.toBe(encrypt('same', 'ctx'))
  })

  test('refuses another context (a ciphertext copied onto another row)', () => {
    const envelope = encrypt('sk-secret', 'user-1:e2b')
    expect(() => decrypt(envelope, 'user-2:e2b')).toThrow()
  })

  test('refuses a tampered or malformed envelope', () => {
    const [version, iv, tag, ciphertext] = encrypt('sk-secret', 'ctx').split('.')
    const flipped = ciphertext!.slice(0, -1) + (ciphertext!.endsWith('A') ? 'B' : 'A')
    expect(() => decrypt([version, iv, tag, flipped].join('.'), 'ctx')).toThrow()
    expect(() => decrypt(['v0', iv, tag, ciphertext].join('.'), 'ctx')).toThrow('Unsupported secret envelope')
    expect(() => decrypt('v1.only-two', 'ctx')).toThrow('Unsupported secret envelope')
  })
})

describe('OAuth state', () => {
  test('verifies for the user who started it, and no one else', () => {
    const state = signState('user-1')
    expect(verifyState(state, 'user-1')).toBe(true)
    expect(verifyState(state, 'user-2')).toBe(false)
  })

  test('expires', () => {
    vi.useFakeTimers()
    const state = signState('user-1', 1000)
    vi.advanceTimersByTime(1001)
    expect(verifyState(state, 'user-1')).toBe(false)
  })

  test('refuses forged or malformed states', () => {
    const [payload] = signState('user-1').split('.')
    expect(verifyState(`${payload}.AAAA`, 'user-1')).toBe(false)
    expect(verifyState('garbage', 'user-1')).toBe(false)
    expect(verifyState('', 'user-1')).toBe(false)
  })
})

describe('desktop tickets', () => {
  test('carry their claims until they expire', () => {
    vi.useFakeTimers()
    const ticket = signDesktopTicket({ userId: 'u', sandboxId: 's' }, 1000)
    expect(verifyDesktopTicket(ticket)).toEqual({ userId: 'u', sandboxId: 's' })
    vi.advanceTimersByTime(1001)
    expect(verifyDesktopTicket(ticket)).toBeNull()
  })

  test('refuse a payload signed for something else', () => {
    const [, signature] = signDesktopTicket({ userId: 'u', sandboxId: 's' }, 1000).split('.')
    const [payload] = signDesktopTicket({ userId: 'u', sandboxId: 'other' }, 1000).split('.')
    expect(verifyDesktopTicket(`${payload}.${signature}`)).toBeNull()
  })
})

// Versions, git tokens and the legacy format: sandbox-tokens.test.ts.
describe('daemon tokens', () => {
  const load = async (id: string) => ({ id, tokenVersion: 0 })

  test('name the sandbox they belong to', async () => {
    expect(await verifyDaemonToken(daemonToken('sbx_123', 0), load)).toEqual({ id: 'sbx_123', tokenVersion: 0 })
  })

  test("refuse another sandbox's signature and malformed tokens", async () => {
    const signature = daemonToken('sbx_a', 0).split('.')[2]
    expect(await verifyDaemonToken(`sbx_b.0.${signature}`, load)).toBeNull()
    expect(await verifyDaemonToken('no-dot', load)).toBeNull()
    expect(await verifyDaemonToken('.0.leading', load)).toBeNull()
  })
})

test('preview signatures are stable, hostname-safe and per port', () => {
  const signature = previewSignature('sbx', 3000)
  expect(signature).toMatch(/^[0-9a-f]{24}$/)
  expect(previewSignature('sbx', 3000)).toBe(signature)
  expect(previewSignature('sbx', 3001)).not.toBe(signature)
})
