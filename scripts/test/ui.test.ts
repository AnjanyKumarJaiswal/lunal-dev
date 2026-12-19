import { describe, expect, test } from 'vitest'
import { hideSecrets } from '../lib/ui.mjs'

describe('hideSecrets', () => {
  test('hides the password of every URL, keeping the rest', () => {
    expect(
      hideSecrets(
        'DATABASE_URL: postgres://postgres:postgres@localhost:51217/template1?sslmode=disable\nshadow postgres://u:p4ss@db:5432/x',
      ),
    ).toBe('DATABASE_URL: postgres://postgres:***@localhost:51217/template1?sslmode=disable\nshadow postgres://u:***@db:5432/x')
  })

  test('leaves URLs without a password and other text alone', () => {
    const text = 'Datasource "db" at "localhost:51217"\nhttps://example.com/a:b\npostgres://user@host/db'
    expect(hideSecrets(text)).toBe(text)
  })
})
