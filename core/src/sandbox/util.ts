import { ProviderError, type ProviderErrorKind } from './types.js'

/** Upper bound on stdout/stderr returned per exec, so a noisy command can't blow up memory or responses. */
export const MAX_OUTPUT_BYTES = 1024 * 1024

export const truncateOutput = (output: string): string => {
  if (Buffer.byteLength(output) <= MAX_OUTPUT_BYTES) return output
  const truncated = Buffer.from(output).subarray(0, MAX_OUTPUT_BYTES).toString('utf8')
  return `${truncated}\n[output truncated at ${MAX_OUTPUT_BYTES} bytes]`
}

export const statusToKind = (status: number | undefined): ProviderErrorKind | undefined => {
  if (status === undefined) return undefined
  if (status === 401 || status === 403) return 'auth'
  if (status === 404 || status === 410) return 'not_found'
  if (status === 429) return 'rate_limited'
  if (status === 402) return 'quota_exceeded'
  if (status === 408 || status === 504) return 'timeout'
  if (status >= 400 && status < 500) return 'invalid_request'
  if (status >= 500) return 'unavailable'
  return undefined
}

const errorMessage = (error: unknown) => (error instanceof Error ? error.message : String(error))

/**
 * A failed DNS lookup anywhere in the error's cause chain: Node's ENOTFOUND /
 * EAI_AGAIN (fetch, sockets) or gRPC's "Name resolution failed" (Modal).
 */
const isDnsFailure = (error: unknown): boolean => {
  for (let e = error, depth = 0; e && depth < 5; e = (e as { cause?: unknown }).cause, depth++) {
    const { code, message, details } = e as { code?: unknown; message?: unknown; details?: unknown }
    if (code === 'ENOTFOUND' || code === 'EAI_AGAIN') return true
    if ([message, details].some((text) => typeof text === 'string' && text.includes('Name resolution failed'))) return true
  }
  return false
}

/**
 * Runs a provider call and converts whatever it throws into a ProviderError,
 * using the adapter's `classify` to pick the kind.
 */
export const withProviderErrors = async <T>(
  provider: string,
  classify: (error: unknown) => ProviderErrorKind | undefined,
  fn: () => Promise<T>,
): Promise<T> => {
  try {
    return await fn()
  } catch (error) {
    if (error instanceof ProviderError) throw error
    const kind =
      (isDnsFailure(error) ? 'dns' : undefined) ??
      classify(error) ??
      (error instanceof Error && (error.name === 'TimeoutError' || error.name === 'AbortError') ? 'timeout' : 'unknown')
    throw new ProviderError(kind, errorMessage(error), provider, error)
  }
}
