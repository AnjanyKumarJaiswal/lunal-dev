import { formatWithOptions } from 'node:util'

/*
 * Keeps secrets out of the server's logs. Errors from sandbox providers, Polar,
 * GitHub and the rest are logged whole, and some SDKs put the request they
 * made inside the error: its headers (Authorization, an API key header), its
 * URL (a password, a ?token=). Logs go to the host (Railway…), where more
 * people can read them than can read the database.
 *
 * Every console call is formatted the way Node would, then passed through
 * redactSecrets before it's written, so no call site has to remember.
 */

const REDACTED = '[redacted]'

/** Names whose values are secrets, as a header, an object key, JSON or a form field. */
const SECRET_NAMES =
  'authorization|proxy-authorization|cookie|set-cookie|x-api-key|api[-_]?key|apikey|api[-_]?token|access[-_]?token|' +
  'refresh[-_]?token|id[-_]?token|auth[-_]?token|token|secret|client[-_]?secret|secret[-_]?key|private[-_]?key|password|passwd'

const rules: [RegExp, string][] = [
  // `authorization: 'Bearer …'` (util.inspect), `"api_key":"…"` (JSON), `password='…'`.
  [new RegExp(`((?:^|[\\s{,(\\[])['"]?(?:${SECRET_NAMES})['"]?\\s*[:=]\\s*)(['"\`])(?:\\\\.|(?!\\2).)*\\2`, 'gim'), `$1$2${REDACTED}$2`],
  // The same with an unquoted value: `Authorization: Bearer abc` in a raw header dump.
  [new RegExp(`((?:^|[\\s{,(\\[])(?:${SECRET_NAMES})\\s*[:=]\\s*)(?!['"\`\\[{])[^\\s,;}\\]]+(?:\\s+(?!\\w+[:=])[^\\s,;}\\]]+)?`, 'gim'), `$1${REDACTED}`],
  // Credentials anywhere in text: a bearer token, or Basic with its base64 (not "Basic setup").
  [/\bBearer\s+[A-Za-z0-9._~+/=-]{8,}/g, `Bearer ${REDACTED}`],
  [/\bBasic\s+(?=[A-Za-z0-9+/]*[0-9+/=])[A-Za-z0-9+/]{12,}={0,2}/g, `Basic ${REDACTED}`],
  // A password in a URL: scheme://user:password@host.
  [/([a-z][a-z0-9+.-]*:\/\/[^\s:/@'"]+:)[^\s@/'"]+@/gi, `$1${REDACTED}@`],
  // Secrets in a query string.
  [/([?&](?:api[-_]?key|key|token|access_token|auth|secret|password|sig|signature|X-Amz-Signature|X-Amz-Credential)=)[^&\s'"#]+/gi, `$1${REDACTED}`],
  // Well-known key formats, wherever they turn up (an error message quoting the key).
  [
    /\b(?:sk-ant-[\w-]{10,}|sk-(?:proj-)?[A-Za-z0-9_-]{20,}|[sr]k_(?:live|test)_[A-Za-z0-9]{10,}|gh[pousr]_[A-Za-z0-9]{20,}|github_pat_\w{20,}|e2b_[A-Za-z0-9]{10,}|dtn_[A-Za-z0-9]{10,}|whsec_[A-Za-z0-9+/=]{10,}|polar_[a-z]+_[A-Za-z0-9]{10,}|xox[abprs]-[A-Za-z0-9-]{10,}|AKIA[0-9A-Z]{16})/g,
    REDACTED,
  ],
  // A private key block (a GitHub App's), with real or escaped (\\n) line breaks.
  [/-----BEGIN [A-Z ]*PRIVATE KEY-----[\s\S]*?-----END [A-Z ]*PRIVATE KEY-----/g, REDACTED],
]

/** `text` with every secret this recognises replaced by [redacted]. */
export const redactSecrets = (text: string): string => rules.reduce((out, [pattern, replacement]) => out.replace(pattern, replacement), text)

const METHODS = ['log', 'info', 'warn', 'error', 'debug', 'trace'] as const
let installed = false

/** Makes every console method redact what it writes. Once per process; import it before anything that logs. */
export const installLogRedaction = () => {
  if (installed) return
  installed = true
  for (const method of METHODS) {
    const original = console[method].bind(console)
    console[method] = (...args: unknown[]) => original(redactSecrets(formatWithOptions({ colors: false, depth: 6 }, ...args)))
  }
}
