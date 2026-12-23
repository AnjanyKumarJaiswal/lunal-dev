import { describe, expect, test } from 'vitest'
import { ProviderError } from '../src/sandbox/types.ts'
import { MAX_OUTPUT_BYTES, statusToKind, truncateOutput, withProviderErrors } from '../src/sandbox/util.ts'

describe('truncateOutput', () => {
  test('leaves output under the limit alone', () => {
    expect(truncateOutput('hello')).toBe('hello')
    const exact = 'a'.repeat(MAX_OUTPUT_BYTES)
    expect(truncateOutput(exact)).toBe(exact)
  })

  test('cuts output over the limit, counting bytes rather than characters', () => {
    const output = 'é'.repeat(MAX_OUTPUT_BYTES) // 2 bytes each
    expect(truncateOutput(output)).toBe(`${'é'.repeat(MAX_OUTPUT_BYTES / 2)}\n[output truncated at ${MAX_OUTPUT_BYTES} bytes]`)
  })

  test('cuts one byte over the limit', () => {
    expect(truncateOutput('a'.repeat(MAX_OUTPUT_BYTES + 1))).toBe(
      `${'a'.repeat(MAX_OUTPUT_BYTES)}\n[output truncated at ${MAX_OUTPUT_BYTES} bytes]`,
    )
  })
})

describe('statusToKind', () => {
  test.each([
    [undefined, undefined],
    [200, undefined],
    [401, 'auth'],
    [403, 'auth'],
    [404, 'not_found'],
    [410, 'not_found'],
    [429, 'rate_limited'],
    [402, 'quota_exceeded'],
    [408, 'timeout'],
    [504, 'timeout'],
    [400, 'invalid_request'],
    [422, 'invalid_request'],
    [500, 'unavailable'],
    [503, 'unavailable'],
  ] as const)('%s → %s', (status, kind) => {
    expect(statusToKind(status)).toBe(kind)
  })
})

describe('withProviderErrors', () => {
  /** What the call rejects with. Fails the test if it resolves instead. */
  const run = async (error: unknown, classify: (e: unknown) => ReturnType<typeof statusToKind> = () => undefined) => {
    const call = withProviderErrors('test', classify, async () => {
      throw error
    })
    await expect(call).rejects.toBeInstanceOf(ProviderError)
    return call.catch((e: unknown) => e as ProviderError)
  }

  test('returns what the call returns', async () => {
    await expect(
      withProviderErrors(
        'test',
        () => undefined,
        async () => 42,
      ),
    ).resolves.toBe(42)
  })

  test('passes a ProviderError through untouched', async () => {
    const original = new ProviderError('auth', 'no', 'test')
    expect(await run(original)).toBe(original)
  })

  test('uses the adapter classification', async () => {
    const error = (await run(new Error('slow down'), () => 'rate_limited')) as ProviderError
    expect(error).toBeInstanceOf(ProviderError)
    expect(error).toMatchObject({ kind: 'rate_limited', message: 'slow down', provider: 'test' })
  })

  test('spots DNS failures anywhere in the cause chain, before classifying', async () => {
    const dns = Object.assign(new Error('getaddrinfo'), { code: 'ENOTFOUND' })
    expect(await run(new Error('fetch failed', { cause: dns }), () => 'unavailable')).toMatchObject({ kind: 'dns' })
    expect(await run({ details: 'Name resolution failed for target' })).toMatchObject({ kind: 'dns' })
  })

  test('treats timeouts and aborts as timeouts, anything else as unknown', async () => {
    const timeout = Object.assign(new Error('t'), { name: 'TimeoutError' })
    const abort = Object.assign(new Error('a'), { name: 'AbortError' })
    expect(await run(timeout)).toMatchObject({ kind: 'timeout' })
    expect(await run(abort)).toMatchObject({ kind: 'timeout' })
    expect(await run('weird')).toMatchObject({ kind: 'unknown', message: 'weird' })
  })
})
