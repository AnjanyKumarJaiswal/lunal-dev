import { describe, expect, test } from 'vitest'
import { errorReason } from '../src/lib/error-reason.ts'

describe('errorReason', () => {
  test('says "no details" when there is nothing to say', () => {
    expect(errorReason(undefined)).toBe('no details')
    expect(errorReason(null)).toBe('no details')
    expect(errorReason({})).toBe('no details')
  })

  test('takes a string as is', () => {
    expect(errorReason('boom')).toBe('boom')
  })

  test('follows the cause chain', () => {
    const error = new Error('fetch failed', { cause: new Error('getaddrinfo ENOTFOUND api.example.com') })
    expect(errorReason(error)).toBe('fetch failed: getaddrinfo ENOTFOUND api.example.com')
  })

  test('skips a cause that repeats what was already said', () => {
    const error = new Error('connect ECONNREFUSED 127.0.0.1:443', { cause: new Error('ECONNREFUSED') })
    expect(errorReason(error)).toBe('connect ECONNREFUSED 127.0.0.1:443')
  })

  test("prefers gRPC's details and drops the method path from its message", () => {
    expect(errorReason({ details: '  sandbox not found ', message: 'ignored' })).toBe('sandbox not found')
    expect(errorReason(new Error('/modal.client.ModalClient/SandboxCreate UNAVAILABLE: try later'))).toBe(
      'UNAVAILABLE: try later',
    )
  })

  test('stops after four causes', () => {
    let error: Error = new Error('e5')
    for (const n of [4, 3, 2, 1]) error = new Error(`e${n}`, { cause: error })
    expect(errorReason(error)).toBe('e1: e2: e3: e4')
  })

  test('clips to 300 characters', () => {
    const reason = errorReason('x'.repeat(500))
    expect(reason).toHaveLength(301)
    expect(reason.endsWith('…')).toBe(true)
  })
})
