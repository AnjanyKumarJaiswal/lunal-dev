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
  const payload = Buffer.from(JSON.stringify({ u: userId, e: Date.now() + ttlMs, n: randomBytes(8).toString('base64url') })).toString(
    'base64url',
  )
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
  const payload = Buffer.from(JSON.stringify({ u: claims.userId, s: claims.sandboxId, e: Date.now() + ttlMs })).toString('base64url')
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

/*
 * Sandbox tokens. Two kinds, each under its own key, so neither is accepted
 * where the other is:
 *
 *   daemon token  `<sandboxId>.<version>.<sig>`
 *     Handed to the daemon (LUNAL_TOKEN) to connect, download its binary, and
 *     key terminal tickets. Never written to disk in the sandbox.
 *   git token     `g1.<sandboxId>.<version>.<expires (unix s)>.<sig>`
 *     Embedded in the sandbox's git credential helper (git-login.ts). Only the
 *     sandbox-git credential endpoint takes it, and only until it expires.
 *
 * `version` is the sandbox row's tokenVersion: bumping it (revokeSandboxTokens)
 * invalidates every token issued for that sandbox. Verification therefore
 * takes a loader for the row and checks its current version; signatures are
 * compared in constant time before anything is loaded.
 */

const daemonKey = Buffer.from(hkdfSync('sha256', key, Buffer.alloc(0), 'daemon-v2', 32))
const gitKey = Buffer.from(hkdfSync('sha256', key, Buffer.alloc(0), 'sandbox-git-v1', 32))

/** How long a git helper token lasts. git-login.ts refreshes it well before then. */
export const GIT_TOKEN_TTL_MS = 12 * 60 * 60_000

const GIT_PREFIX = 'g1'
const ID = /^[A-Za-z0-9_-]{1,64}$/
const INT = /^(0|[1-9][0-9]{0,9})$/

const sign = (secret: Buffer, payload: string) => createHmac('sha256', secret).update(payload).digest('base64url')

/** Constant-time check of a base64url signature against the one expected for `payload`. */
const signed = (secret: Buffer, payload: string, signature: string) => {
  const given = Buffer.from(signature)
  const expected = Buffer.from(sign(secret, payload))
  return given.length === expected.length && timingSafeEqual(given, expected)
}

/** A sandbox row as far as token checks need it. */
export interface TokenOwner {
  tokenVersion: number
}

/** Loads the sandbox a token names (null if there's none). */
export type TokenOwnerLoader<T extends TokenOwner> = (sandboxId: string) => Promise<T | null>

/** The token a sandbox's daemon connects with, at the sandbox's current token version. */
export const daemonToken = (sandboxId: string, version: number) => {
  const payload = `${sandboxId}.${version}`
  return `${payload}.${sign(daemonKey, payload)}`
}

/** The sandbox and version a daemon token was signed for, or null if it isn't a well-formed one of ours. */
export const parseDaemonToken = (token: string): { sandboxId: string; version: number } | null => {
  const parts = token.split('.')
  if (parts.length !== 3) return null
  const [sandboxId, version, signature] = parts as [string, string, string]
  if (!ID.test(sandboxId) || !INT.test(version)) return null
  return signed(daemonKey, `${sandboxId}.${version}`, signature) ? { sandboxId, version: Number(version) } : null
}

/**
 * The sandbox a daemon token belongs to, loaded with `load`, or null: not one
 * of ours, an unknown sandbox, or revoked (its version isn't the sandbox's).
 */
export const verifyDaemonToken = async <T extends TokenOwner>(token: string, load: TokenOwnerLoader<T>): Promise<T | null> => {
  const claims = parseDaemonToken(token)
  if (!claims) return null
  const sandbox = await load(claims.sandboxId)
  return sandbox && sandbox.tokenVersion === claims.version ? sandbox : null
}

/** A token for the sandbox's git credential helper: good for the credential endpoint only, until `expiresAt`. */
export const gitHelperToken = (sandboxId: string, version: number, now = Date.now()) => {
  const expiresAt = Math.floor((now + GIT_TOKEN_TTL_MS) / 1000)
  const payload = `${GIT_PREFIX}.${sandboxId}.${version}.${expiresAt}`
  return { token: `${payload}.${sign(gitKey, payload)}`, expiresAt: expiresAt * 1000 }
}

/** The sandbox a git helper token belongs to, loaded with `load`, or null: forged, expired, unknown or revoked. */
export const verifyGitHelperToken = async <T extends TokenOwner>(
  token: string,
  load: TokenOwnerLoader<T>,
  now = Date.now(),
): Promise<T | null> => {
  const parts = token.split('.')
  if (parts.length !== 5) return null
  const [prefix, sandboxId, version, expires, signature] = parts as [string, string, string, string, string]
  if (prefix !== GIT_PREFIX || !ID.test(sandboxId) || !INT.test(version) || !INT.test(expires)) return null
  if (!signed(gitKey, `${prefix}.${sandboxId}.${version}.${expires}`, signature)) return null
  if (Number(expires) * 1000 <= now) return null
  const sandbox = await load(sandboxId)
  return sandbox && sandbox.tokenVersion === Number(version) ? sandbox : null
}

/*
 * Transitional: daemons started before token versions existed hold
 * `<sandboxId>.<HMAC(daemon-v1 key, sandboxId)>`. Taken only for a daemon's
 * connection (not the binary or git endpoints), and only while the sandbox
 * is still at version 0, so a running daemon (and its agent runs and shells)
 * survives the deploy. Its next restart bumps the version, which retires it.
 *
 * Old git helpers held this token, so copies of it can be lying around in a
 * sandbox. So it's taken only for LEGACY_DAEMON_TOKEN_GRACE_MS after the
 * deploy that brought token versions in (services/sandbox-tokens.ts sets the
 * cutoff from it at startup), after which a daemon still holding one is
 * turned away and started over with a new token (daemon-service.ts) on next
 * use. Remove this once that week has passed everywhere.
 */
export const LEGACY_DAEMON_TOKEN_GRACE_MS = 7 * 24 * 60 * 60_000

/** Until the deploy time is known: a week from now, so nothing is cut off early. */
let legacyCutoff = Date.now() + LEGACY_DAEMON_TOKEN_GRACE_MS

/** When legacy daemon tokens stop being taken (ms since the epoch). */
export const legacyDaemonTokensUntil = () => legacyCutoff

/** Sets the cutoff to a week after the deploy (ms since the epoch) that brought token versions in. */
export const setLegacyDeployTime = (deployedAt: number) => {
  legacyCutoff = deployedAt + LEGACY_DAEMON_TOKEN_GRACE_MS
}

const legacyDaemonKey = Buffer.from(hkdfSync('sha256', key, Buffer.alloc(0), 'daemon-v1', 32))

/** The legacy token for a sandbox: only for keying terminal tickets of a daemon that connected with one. */
export const legacyDaemonToken = (sandboxId: string) => `${sandboxId}.${sign(legacyDaemonKey, sandboxId)}`

/** The sandbox of a daemon that connected with a legacy token, if it may still: signed by us and at version 0. */
export const verifyLegacyDaemonToken = async <T extends TokenOwner>(
  token: string,
  load: TokenOwnerLoader<T>,
  now = Date.now(),
): Promise<T | null> => {
  if (now >= legacyCutoff) return null
  const parts = token.split('.')
  if (parts.length !== 2) return null
  const [sandboxId, signature] = parts as [string, string]
  if (!ID.test(sandboxId) || !signed(legacyDaemonKey, sandboxId, signature)) return null
  const sandbox = await load(sandboxId)
  return sandbox && sandbox.tokenVersion === 0 ? sandbox : null
}

/** How long a terminal ticket can be used for: with room for a sandbox clock that's a little off. */
const TERMINAL_TICKET_MS = 2 * 60_000

/**
 * A ticket for a browser to open one shell straight on its sandbox's daemon
 * (DAEMON_TERMINAL_PORT): `<payload>.<signature>`, the payload base64url JSON
 * { s: token subject, t: shell id, e: expiry (ms), n: nonce }, signed with
 * HMAC-SHA256 under the daemon token of the connected daemon (`version` is the
 * token version it connected with, null for a legacy token), which only core
 * and that daemon know.
 * `s` is the token without its signature (`<sandboxId>.<version>`, or the
 * sandbox id for a legacy token), which is what the daemon compares it to. The daemon takes each once (daemon/src/direct.ts).
 */
export const terminalTicket = (sandboxId: string, version: number | null, terminal: string) => {
  const token = version === null ? legacyDaemonToken(sandboxId) : daemonToken(sandboxId, version)
  const claims = {
    s: version === null ? sandboxId : `${sandboxId}.${version}`,
    t: terminal,
    e: Date.now() + TERMINAL_TICKET_MS,
    n: randomBytes(12).toString('base64url'),
  }
  const payload = Buffer.from(JSON.stringify(claims)).toString('base64url')
  return `${payload}.${createHmac('sha256', token).update(payload).digest('base64url')}`
}
