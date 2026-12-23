import { HttpError } from './http-error.js'
import { SlackError } from './slack-client.js'

/** Log correlation and failure class without payloads, tokens or provider error text. */
export const logSlackTaskFailure = (stage: string, requestId: string, error: unknown) => {
  const code = error instanceof SlackError || error instanceof HttpError ? error.code : undefined
  const safeCode = code && /^[a-z0-9_]{1,64}$/.test(code) ? code : undefined
  const kind = error instanceof SlackError ? 'SlackError'
    : error instanceof HttpError ? 'HttpError'
    : error instanceof Error && error.name === 'TimeoutError' ? 'TimeoutError' : 'UnexpectedError'
  console.warn('Slack task operation failed', { stage, requestId, kind, code: safeCode })
}
