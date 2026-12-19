import { describe, expect, test } from 'vitest'
import { getEnv, isPlaceholder, isPublishableKey, isSecretKey, redact, setEnv } from '../lib/env-file.mjs'

const example = `# Database
DATABASE_URL="postgres://localhost:51218/db?sslmode=disable"
PORT=4000 # the API
export TOKEN='abc'
# SANDBOX_API_URL=https://example.com
EMPTY=
`

describe('getEnv', () => {
  test('reads plain, quoted, exported and commented values', () => {
    expect(getEnv(example, 'DATABASE_URL')).toBe('postgres://localhost:51218/db?sslmode=disable')
    expect(getEnv(example, 'PORT')).toBe('4000')
    expect(getEnv(example, 'TOKEN')).toBe('abc')
    expect(getEnv(example, 'EMPTY')).toBe('')
  })

  test('treats missing and commented-out names as unset', () => {
    expect(getEnv(example, 'SANDBOX_API_URL')).toBeUndefined()
    expect(getEnv(example, 'NOPE')).toBeUndefined()
  })

  test('matches whole names only', () => {
    expect(getEnv('SHADOW_DATABASE_URL=x\n', 'DATABASE_URL')).toBeUndefined()
  })

  test('reads values the way dotenv does: the last assignment wins, multi-line values whole', () => {
    expect(getEnv('A=1\nA=2\n', 'A')).toBe('2')
    expect(getEnv('KEY="-----BEGIN-----\nabc\n-----END-----"\n', 'KEY')).toBe('-----BEGIN-----\nabc\n-----END-----')
    expect(getEnv('KEY="line1\\nline2"\n', 'KEY')).toBe('line1\nline2')
  })
})

describe('setEnv', () => {
  test('replaces an existing value and leaves everything else as it was', () => {
    const next = setEnv(example, 'PORT', '5000')
    expect(next).toBe(example.replace('PORT=4000 # the API', 'PORT=5000'))
  })

  test('fills a commented-out line in place', () => {
    const next = setEnv(example, 'SANDBOX_API_URL', 'https://tunnel.dev')
    expect(next).toContain('\nSANDBOX_API_URL=https://tunnel.dev\nEMPTY=')
    expect(getEnv(next, 'SANDBOX_API_URL')).toBe('https://tunnel.dev')
  })

  test('adds a new line at the end, with a newline before it if needed', () => {
    expect(setEnv('A=1', 'B', '2')).toBe('A=1\nB=2\n')
    expect(setEnv('A=1\n', 'B', '2')).toBe('A=1\nB=2\n')
    expect(setEnv('', 'B', '2')).toBe('B=2\n')
  })

  test('quotes values that need it, and reads them back', () => {
    for (const value of ['has space', 'a #b', 'say "hi"', "it's", 'back\\slash', '']) {
      expect(getEnv(setEnv('', 'K', value), 'K')).toBe(value)
    }
    expect(setEnv('', 'K', 'has space')).toBe('K="has space"\n')
    expect(setEnv('', 'K', 'say "hi"')).toBe(`K='say "hi"'\n`)
  })

  test('keeps $ and other replacement patterns literally', () => {
    expect(getEnv(setEnv('K=old\n', 'K', 'a$&b$1'), 'K')).toBe('a$&b$1')
  })

  test('round-trips a base64 key', () => {
    const key = 'q+/Wl0Zr8mZr3iJ4xQ5h8pYx3Cq0g0h1v3l8Zr8mZr0='
    expect(getEnv(setEnv('CREDENTIALS_ENCRYPTION_KEY=\n', 'CREDENTIALS_ENCRYPTION_KEY', key), 'CREDENTIALS_ENCRYPTION_KEY')).toBe(key)
  })
})

describe('setEnv refuses edits it could get wrong', () => {
  test('a name assigned more than once, in either of dotenv’s forms', () => {
    expect(() => setEnv('A=1\nA=2\n', 'A', '3')).toThrow('A is set more than once')
    expect(() => setEnv('DATABASE_URL=a\nDATABASE_URL: postgres://elsewhere\n', 'DATABASE_URL', 'b')).toThrow('more than once')
  })

  test('a result dotenv would read differently', () => {
    // `A: 1` is an assignment to dotenv; the edit must replace it, and a check catches any miss.
    expect(getEnv(setEnv('A: 1\n', 'A', '2'), 'A')).toBe('2')
  })

  test('a value spanning several lines', () => {
    expect(() => setEnv('KEY="-----BEGIN-----\nabc\n-----END-----"\n', 'KEY', 'x')).toThrow('spans several lines')
  })

  test('a value it can’t quote', () => {
    expect(() => setEnv('', 'K', 'a\nb')).toThrow()
    expect(() => setEnv('', 'K', `both " and '`)).toThrow()
  })
})

describe('Clerk keys and URLs', () => {
  test('tell publishable from secret keys', () => {
    expect(isPublishableKey('pk_test_Y2xlcmsuZXhhbXBsZS5jb20k')).toBe(true)
    expect(isPublishableKey('pk_live_Y2xlcmsuZXhhbXBsZS5jb20k')).toBe(true)
    // Shaped like a key, but core would reject it: not base64 of a host ending in $.
    expect(isPublishableKey('pk_test_FakePublic123')).toBe(false)
    expect(isPublishableKey('sk_test_abc')).toBe(false)
    expect(isPublishableKey('pk_test_xxx')).toBe(false)
    expect(isPublishableKey(undefined)).toBe(false)
    expect(isSecretKey('sk_live_abc')).toBe(true)
    expect(isSecretKey('pk_test_Y2xlcmsuZXhhbXBsZS5jb20k')).toBe(false)
    expect(isSecretKey('sk_test_xxx')).toBe(false)
  })

  test('redact hides a URL’s password', () => {
    expect(redact('postgres://user:hunter2@db:5432/x?sslmode=disable')).toBe('postgres://user:***@db:5432/x?sslmode=disable')
    expect(redact('postgres://db/x')).toBe('postgres://db/x')
    expect(redact('nope')).toBe('(not a URL)')
  })
})

describe('isPlaceholder', () => {
  test.each(['', undefined, 'sk_test_xxx', 'pk_test_xxx', 'whsec_xxx'])('%j is a placeholder', (value) => {
    expect(isPlaceholder(value)).toBe(true)
  })

  test.each(['sk_test_abc123', 'pk_live_Y2xlcmsuZXhhbXBsZS5jb20k', 'anything'])('%j is a real value', (value) => {
    expect(isPlaceholder(value)).toBe(false)
  })
})
