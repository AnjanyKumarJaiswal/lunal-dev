import { describe, expect, test } from 'vitest'
import { authorizedPartiesFor, isAllowedOrigin } from '../src/lib/origins.ts'

// WEB_ORIGINS for tests (test/setup.ts): http://localhost:3000,https://*.preview.example.com

describe('isAllowedOrigin', () => {
  test('allows exact origins', () => {
    expect(isAllowedOrigin('http://localhost:3000')).toBe(true)
  })

  test('allows one label under a wildcard', () => {
    expect(isAllowedOrigin('https://abc-123.preview.example.com')).toBe(true)
    expect(isAllowedOrigin('https://ABC.preview.example.com')).toBe(true)
  })

  test.each([
    undefined,
    null,
    '',
    'http://localhost:3001',
    'https://localhost:3000',
    'https://preview.example.com',
    'https://a.b.preview.example.com',
    'http://abc.preview.example.com',
    'https://abc.preview.example.com:8443',
    'https://abc.preview.example.com.evil.com',
    'https://abcpreview.example.com',
    'https://-abc.preview.example.com',
  ])('refuses %j', (origin) => {
    expect(isAllowedOrigin(origin)).toBe(false)
  })
})

describe('authorizedPartiesFor', () => {
  test('passes an allowed origin through as the one party', () => {
    expect(authorizedPartiesFor('https://abc.preview.example.com')).toEqual(['https://abc.preview.example.com'])
  })

  test('falls back to the exact origins', () => {
    expect(authorizedPartiesFor('https://evil.com')).toEqual(['http://localhost:3000'])
    expect(authorizedPartiesFor(undefined)).toEqual(['http://localhost:3000'])
  })
})
