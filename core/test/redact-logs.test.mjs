import assert from 'node:assert/strict'
import test from 'node:test'
import { inspect } from 'node:util'
import { redactSecrets } from '../src/lib/redact-logs.ts'

const SECRETS = [
  'e2b_0123456789abcdefABCDEF',
  'sk-ant-api03-AbCdEf0123456789xyz',
  'sk_live_0123456789abcdef',
  'ghp_0123456789abcdefghijABCDEFGHIJ',
  'supersecretvalue42',
  'hunter2pass',
  'qs-token-value-99',
]
const leaks = (text) => SECRETS.filter((secret) => text.includes(secret))

test('an SDK error carrying its request (axios-style) loses its credentials', () => {
  const error = Object.assign(new Error('Request failed with status code 401'), {
    config: {
      url: 'https://api.e2b.dev/sandboxes?api_key=qs-token-value-99',
      headers: { Authorization: 'Bearer supersecretvalue42', 'X-API-Key': 'e2b_0123456789abcdefABCDEF', Accept: 'application/json' },
      data: '{"password":"hunter2pass","template":"base"}',
    },
    response: { status: 401, data: { message: 'invalid key sk-ant-api03-AbCdEf0123456789xyz' } },
  })
  const out = redactSecrets(inspect(error, { depth: 6 }))
  assert.deepEqual(leaks(out), [])
  // What helps debugging stays.
  for (const kept of ['Request failed with status code 401', 'api.e2b.dev/sandboxes', 'application/json', 'template', 'status: 401']) {
    assert.ok(out.includes(kept), kept)
  }
})

test('a cause chain, a fetch Headers object and raw header text', () => {
  const headers = new Headers({ authorization: 'Bearer supersecretvalue42', cookie: 'session=hunter2pass' })
  const error = new Error('fetch failed', { cause: Object.assign(new Error('upstream'), { headers }) })
  assert.deepEqual(leaks(redactSecrets(inspect(error, { depth: 6 }))), [])
  assert.deepEqual(leaks(redactSecrets('Authorization: Bearer supersecretvalue42\nCookie: hunter2pass')), [])
  assert.equal(redactSecrets('sent Basic dXNlcjpodW50ZXIycGFzcw=='), 'sent Basic [redacted]')
})

test('URLs with a password, and well-known key formats in plain messages', () => {
  const out = redactSecrets(
    'connect postgres://user:hunter2pass@db:5432/x failed; key ghp_0123456789abcdefghijABCDEFGHIJ and sk_live_0123456789abcdef rejected',
  )
  assert.deepEqual(leaks(out), [])
  assert.ok(out.includes('postgres://user:[redacted]@db:5432/x'))
})

test('a private key block', () => {
  const pem = '-----BEGIN RSA PRIVATE KEY-----\nMIIEow\nabc\n-----END RSA PRIVATE KEY-----'
  assert.equal(redactSecrets(`key: ${JSON.stringify(pem)}`).includes('MIIEow'), false)
  assert.equal(redactSecrets(pem), '[redacted]')
})

test('ordinary log lines are left alone', () => {
  for (const line of [
    '[sandbox] deleted 3 unused sandbox(es)',
    '[daemon] connected sbx_123 v0.1.0',
    '[task] naming: no title { status: "done", steps: 4 }',
    'max_tokens: 4096, tokens used: 120',
    'core running on http://localhost:4000',
    '[polar] order ord_123: no matching user',
    'Model list fetch failed: TypeError: fetch failed',
    'Basic configuration is missing; Token verification failed',
    'WWW-Authenticate: Bearer realm="api"',
  ]) {
    assert.equal(redactSecrets(line), line)
  }
})
