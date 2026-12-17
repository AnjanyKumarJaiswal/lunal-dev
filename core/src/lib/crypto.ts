import { createCipheriv, createDecipheriv, createHmac, hkdfSync, randomBytes, timingSafeEqual } from 'node:crypto'
import { env } from '../config/env.js'

const ALGORITHM = 'aes-256-gcm'
const VERSION = 'v1'
const key = Buffer.from(env.CREDENTIALS_ENCRYPTION_KEY, 'base64')

/**
 * Encrypts `plaintext` into a self-describing envelope: `v1.<iv>.<tag>.<ciphertext>`.
 *
 * `context` is bound as additional authenticated data, so a ciphertext copied
 * onto another row (another user, another provider) fails to decrypt instead
 * of silently handing over someone else's keys.
 */
export const encrypt = (plaintext: string, context: string): string => {
  const iv = randomBytes(12)
  const cipher = createCipheriv(ALGORITHM, key, iv)
  cipher.setAAD(Buffer.from(context))
  const ciphertext = Buffer.concat([cipher.update(plaintext, 'utf8'), cipher.final()])
  return [VERSION, iv, cipher.getAuthTag(), ciphertext]
    .map((part) => (typeof part === 'string' ? part : part.toString('base64url')))
    .join('.')
}

export const decrypt = (envelope: string, context: string): string => {
  const [version, iv, tag, ciphertext] = envelope.split('.')
  if (version !== VERSION || !iv || !tag || !ciphertext) throw new Error('Unsupported secret envelope')

  const decipher = createDecipheriv(ALGORITHM, key, Buffer.from(iv, 'base64url'))
  decipher.setAAD(Buffer.from(context))
  decipher.setAuthTag(Buffer.from(tag, 'base64url'))
  return Buffer.concat([decipher.update(Buffer.from(ciphertext, 'base64url')), decipher.final()]).toString('utf8')
}

const stateKey = Buffer.from(hkdfSync('sha256', key, Buffer.alloc(0), 'oauth-state-v1', 32))

/**
 * Signed, expiring OAuth `state` bound to one user, so a callback can only
 * complete for the user who started it (prevents account-linking CSRF).
 */
export const signState = (userId: string, ttlMs = 10 * 60_000) => {
  const payload = Buffer.from(
    JSON.stringify({ u: userId, e: Date.now() + ttlMs, n: randomBytes(8).toString('base64url') }),
  ).toString('base64url')
  return `${payload}.${createHmac('sha256', stateKey).update(payload).digest('base64url')}`
}

export const verifyState = (state: string, userId: string): boolean => {
  const [payload, signature] = state.split('.')
  if (!payload || !signature) return false
  const expected = createHmac('sha256', stateKey).update(payload).digest()
  const given = Buffer.from(signature, 'base64url')
  if (given.length !== expected.length || !timingSafeEqual(given, expected)) return false
  try {
    const { u, e } = JSON.parse(Buffer.from(payload, 'base64url').toString()) as { u: string; e: number }
    return u === userId && e > Date.now()
  } catch {
    return false
  }
}

const previewKey = Buffer.from(hkdfSync('sha256', key, Buffer.alloc(0), 'preview-v1', 32))

/** Signs a preview's sandbox and port, so its hostname can't be forged. Hex: hostnames are case-insensitive. */
export const previewSignature = (sandboxId: string, port: number) =>
  createHmac('sha256', previewKey).update(`${sandboxId}:${port}`).digest('hex').slice(0, 24)

const desktopKey = Buffer.from(hkdfSync('sha256', key, Buffer.alloc(0), 'desktop-v1', 32))

/** The password of a sandbox's desktop server. Only our gateway sends it; browsers never see it. */
export const desktopPassword = (sandboxId: string) =>
  createHmac('sha256', desktopKey).update(`password:${sandboxId}`).digest('base64url').slice(0, 32)

/**
 * A ticket that lets one browser open one sandbox's desktop. The desktop is
 * framed from the sandbox's own origin, where our session can't follow, so the
 * authenticated API hands this out and the desktop's URL carries it.
 */
export const signDesktopTicket = (claims: { userId: string; sandboxId: string }, ttlMs: number) => {
  const payload = Buffer.from(JSON.stringify({ u: claims.userId, s: claims.sandboxId, e: Date.now() + ttlMs })).toString(
    'base64url',
  )
  return `${payload}.${createHmac('sha256', desktopKey).update(payload).digest('base64url')}`
}

export const verifyDesktopTicket = (ticket: string): { userId: string; sandboxId: string } | null => {
  const [payload, signature] = ticket.split('.')
  if (!payload || !signature) return null
  const expected = createHmac('sha256', desktopKey).update(payload).digest()
  const given = Buffer.from(signature, 'base64url')
  if (given.length !== expected.length || !timingSafeEqual(given, expected)) return null
  try {
    const { u, s, e } = JSON.parse(Buffer.from(payload, 'base64url').toString()) as { u: string; s: string; e: number }
    return e > Date.now() ? { userId: u, sandboxId: s } : null
  } catch {
    return null
  }
}

const devtoolsKey = Buffer.from(hkdfSync('sha256', key, Buffer.alloc(0), 'devtools-v1', 32))

/**
 * The secret that scopes a sandbox's preview DevTools: its pages and the
 * DevTools panel find each other under it. Derived, not stored, so it
 * survives restarts; unguessable without the server key.
 */
export const devtoolsToken = (sandboxId: string) => createHmac('sha256', devtoolsKey).update(sandboxId).digest('base64url').slice(0, 32)

const daemonKey = Buffer.from(hkdfSync('sha256', key, Buffer.alloc(0), 'daemon-v1', 32))

const daemonSignature = (sandboxId: string) => createHmac('sha256', daemonKey).update(sandboxId).digest('base64url')

/**
 * The token a sandbox's daemon connects with: `<sandboxId>.<signature>`.
 * Derived, not stored; it stops working when its sandbox ends, since core
 * only accepts daemons of live sandboxes.
 */
export const daemonToken = (sandboxId: string) => `${sandboxId}.${daemonSignature(sandboxId)}`

/** The sandbox a daemon token belongs to, or null if it isn't one of ours. */
export const verifyDaemonToken = (token: string): string | null => {
  const dot = token.lastIndexOf('.')
  if (dot <= 0) return null
  const sandboxId = token.slice(0, dot)
  const given = Buffer.from(token.slice(dot + 1))
  const expected = Buffer.from(daemonSignature(sandboxId))
  return given.length === expected.length && timingSafeEqual(given, expected) ? sandboxId : null
}

/** How long a terminal ticket can be used for: with room for a sandbox clock that's a little off. */
const TERMINAL_TICKET_MS = 2 * 60_000

/**
 * A ticket for a browser to open one shell straight on its sandbox's daemon
 * (DAEMON_TERMINAL_PORT): `<payload>.<signature>`, the payload base64url JSON
 * { s: sandbox id, t: shell id, e: expiry (ms), n: nonce }, signed with
 * HMAC-SHA256 under the sandbox's daemon token, which only core and that
 * daemon know. The daemon takes each once (daemon/src/direct.ts).
 */
export const terminalTicket = (sandboxId: string, terminal: string) => {
  const claims = { s: sandboxId, t: terminal, e: Date.now() + TERMINAL_TICKET_MS, n: randomBytes(12).toString('base64url') }
  const payload = Buffer.from(JSON.stringify(claims)).toString('base64url')
  return `${payload}.${createHmac('sha256', daemonToken(sandboxId)).update(payload).digest('base64url')}`
}
