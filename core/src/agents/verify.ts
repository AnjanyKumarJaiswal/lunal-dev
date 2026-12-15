import Anthropic from '@anthropic-ai/sdk'
import { ProviderError } from '../sandbox/types.js'
import { statusToKind, withProviderErrors } from '../sandbox/util.js'

/**
 * Cheap, read-only key checks against each model provider. All throw
 * ProviderError('auth') when the key is rejected.
 */

const TIMEOUT_MS = 15_000

export const verifyAnthropicKey = (connector: string, apiKey: string) =>
  withProviderErrors(
    connector,
    (error) => {
      if (error instanceof Anthropic.AuthenticationError || error instanceof Anthropic.PermissionDeniedError) return 'auth'
      if (error instanceof Anthropic.RateLimitError) return 'rate_limited'
      if (error instanceof Anthropic.APIError) return statusToKind(error.status)
      return undefined
    },
    async () => {
      const client = new Anthropic({ apiKey, timeout: TIMEOUT_MS, maxRetries: 1 })
      await client.models.list({ limit: 1 })
    },
  )

/** Claude subscription tokens (`claude setup-token`) can't be checked without spending usage, so only the shape is. */
export const verifyClaudeOAuthToken = async (connector: string, token: string) => {
  if (!/^sk-ant-oat\d*-[\w-]{20,}$/.test(token)) {
    throw new ProviderError('auth', 'Not a Claude OAuth token (expected sk-ant-oat…).', connector)
  }
  // Then ask Anthropic, without spending any usage: the plan's usage page answers 401 for a
  // token that's cut short, mistyped or revoked. Anything else (a token without that scope,
  // Anthropic down, no network) lets it through: running a task is the real check.
  const response = await fetch('https://api.anthropic.com/api/oauth/usage', {
    headers: { authorization: `Bearer ${token}`, 'anthropic-beta': 'oauth-2025-04-20' },
    signal: AbortSignal.timeout(TIMEOUT_MS),
  }).catch(() => null)
  if (response?.status === 401) {
    throw new ProviderError(
      'auth',
      'the token is cut short, mistyped or revoked. Run `lunal-cli login claude` again and paste the whole token it prints.',
      connector,
    )
  }
}

/** A key checked by one authenticated GET (a model list, usually). */
export const verifyByRequest = (connector: string, url: string, headers: Record<string, string> = {}) =>
  withProviderErrors(
    connector,
    () => undefined,
    async () => {
      const response = await fetch(url, { headers, signal: AbortSignal.timeout(TIMEOUT_MS) })
      if (response.ok) return
      throw new ProviderError(statusToKind(response.status) ?? 'unknown', `${response.status} ${response.statusText}`.trim(), connector)
    },
  )

/** Keys that can't be checked without spending usage: only their shape is. */
export const verifyShape = async (connector: string, key: string, pattern: RegExp, expected: string) => {
  if (!pattern.test(key.trim())) throw new ProviderError('auth', `That doesn’t look like ${expected}.`, connector)
}
