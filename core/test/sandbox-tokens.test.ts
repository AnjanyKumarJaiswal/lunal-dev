import assert from 'node:assert/strict'
import { createHmac } from 'node:crypto'
import { test } from 'vitest'
import {
  daemonToken,
  gitHelperToken,
  GIT_TOKEN_TTL_MS,
  LEGACY_DAEMON_TOKEN_GRACE_MS,
  legacyDaemonTokensUntil,
  legacyDaemonToken,
  parseDaemonToken,
  setLegacyDeployTime,
  terminalTicket,
  verifyDaemonToken,
  verifyGitHelperToken,
  verifyLegacyDaemonToken,
} from '../src/lib/crypto.ts'

const A = 'cmabc123sandboxa'
const B = 'cmabc123sandboxb'
/** A fake database: sandbox id → current token version. */
const loader = (versions: Record<string, number>) => async (id: string) => (id in versions ? { id, tokenVersion: versions[id] } : null)
const db = loader({ [A]: 0, [B]: 0 })

/** Same length, last signature character changed: reaches the constant-time compare. */
const flipLast = (token: string) => token.slice(0, -1) + (token.at(-1) === 'A' ? 'B' : 'A')

test('a daemon token verifies for its own sandbox at the current version', async () => {
  const token = daemonToken(A, 0)
  assert.match(token, /^cmabc123sandboxa\.0\.[A-Za-z0-9_-]{43}$/)
  assert.deepEqual(await verifyDaemonToken(token, db), { id: A, tokenVersion: 0 })
  assert.deepEqual(parseDaemonToken(token), { sandboxId: A, version: 0 })
})

test('a git token verifies for its own sandbox until it expires', async () => {
  const now = Date.now()
  const { token, expiresAt } = gitHelperToken(A, 0, now)
  assert.match(token, /^g1\.cmabc123sandboxa\.0\.\d+\.[A-Za-z0-9_-]{43}$/)
  assert.ok(expiresAt > now + GIT_TOKEN_TTL_MS - 1000 && expiresAt <= now + GIT_TOKEN_TTL_MS)
  assert.deepEqual(await verifyGitHelperToken(token, db, now), { id: A, tokenVersion: 0 })
  assert.ok(await verifyGitHelperToken(token, db, expiresAt - 1))
})

test('the git token is not a daemon token, and the daemon token is not a git token', async () => {
  const git = gitHelperToken(A, 0).token
  assert.equal(await verifyDaemonToken(git, db), null)
  assert.equal(await verifyLegacyDaemonToken(git, db), null)
  assert.equal(parseDaemonToken(git), null)
  // Even reshaped into the daemon format, its signature is under another key.
  const [, id, version, , signature] = git.split('.')
  assert.equal(await verifyDaemonToken(`${id}.${version}.${signature}`, db), null)

  const daemon = daemonToken(A, 0)
  assert.equal(await verifyGitHelperToken(daemon, db), null)
  const [, v, sig] = daemon.split('.')
  assert.equal(await verifyGitHelperToken(`g1.${A}.${v}.9999999999.${sig}`, db), null)
  assert.equal(await verifyGitHelperToken(legacyDaemonToken(A), db), null)
})

test('a token for one sandbox does not pass for another', async () => {
  const daemon = daemonToken(A, 0)
  assert.equal(await verifyDaemonToken(daemon.replace(A, B), db), null)
  const git = gitHelperToken(A, 0).token
  assert.equal(await verifyGitHelperToken(git.replace(A, B), db), null)
  // And an unknown sandbox is turned away even with a good signature.
  assert.equal(await verifyDaemonToken(daemonToken('cmunknown', 0), db), null)
})

test('an expired git token is rejected', async () => {
  const issued = Date.now() - GIT_TOKEN_TTL_MS - 1000
  const { token, expiresAt } = gitHelperToken(A, 0, issued)
  assert.ok(expiresAt < Date.now())
  assert.equal(await verifyGitHelperToken(token, db), null)
  assert.equal(await verifyGitHelperToken(token, db, expiresAt), null)
  // Pushing the expiry out breaks the signature.
  const parts = token.split('.')
  parts[3] = String(Number(parts[3]) + GIT_TOKEN_TTL_MS)
  assert.equal(await verifyGitHelperToken(parts.join('.'), db, issued), null)
})

test('bumping the version invalidates tokens issued before', async () => {
  const daemon = daemonToken(A, 0)
  const git = gitHelperToken(A, 0).token
  const legacy = legacyDaemonToken(A)
  const bumped = loader({ [A]: 1 })
  assert.equal(await verifyDaemonToken(daemon, bumped), null)
  assert.equal(await verifyGitHelperToken(git, bumped), null)
  assert.equal(await verifyLegacyDaemonToken(legacy, bumped), null)
  // The new ones pass.
  assert.ok(await verifyDaemonToken(daemonToken(A, 1), bumped))
  assert.ok(await verifyGitHelperToken(gitHelperToken(A, 1).token, bumped))
  // A token can't claim the new version.
  assert.equal(await verifyDaemonToken(daemon.replace(`${A}.0.`, `${A}.1.`), bumped), null)
})

test('legacy daemon tokens connect only at version 0, and only until a week after the deploy', async () => {
  const deployedAt = Date.parse('2026-12-21T10:00:00Z')
  setLegacyDeployTime(deployedAt)
  assert.equal(legacyDaemonTokensUntil(), deployedAt + LEGACY_DAEMON_TOKEN_GRACE_MS)
  assert.equal(LEGACY_DAEMON_TOKEN_GRACE_MS, 7 * 24 * 60 * 60_000)
  const legacy = legacyDaemonToken(A)
  const before = legacyDaemonTokensUntil() - 1
  assert.deepEqual(await verifyLegacyDaemonToken(legacy, db, before), { id: A, tokenVersion: 0 })
  assert.equal(await verifyDaemonToken(legacy, db), null)
  assert.equal(await verifyLegacyDaemonToken(flipLast(legacy), db, before), null)
  assert.equal(await verifyLegacyDaemonToken(legacy, db, legacyDaemonTokensUntil()), null)
})

test('forged and malformed tokens are rejected on both compare paths', async () => {
  const daemon = daemonToken(A, 0)
  const git = gitHelperToken(A, 0).token
  // Same length, wrong signature: the timingSafeEqual path.
  assert.equal(await verifyDaemonToken(flipLast(daemon), db), null)
  assert.equal(await verifyGitHelperToken(flipLast(git), db), null)
  // Wrong length: turned away before comparing.
  assert.equal(await verifyDaemonToken(daemon.slice(0, -1), db), null)
  assert.equal(await verifyDaemonToken(daemon + 'A', db), null)
  assert.equal(await verifyGitHelperToken(git.slice(0, -2), db), null)
  for (const bad of [
    '',
    '.',
    '..',
    `${A}..`,
    `${A}.x.${daemon.split('.')[2]}`,
    `${A}.01.${daemon.split('.')[2]}`,
    `.0.${daemon.split('.')[2]}`,
  ]) {
    assert.equal(await verifyDaemonToken(bad, db), null, bad)
  }
  for (const bad of ['', 'g1....', `g2${git.slice(2)}`, `${git}.x`]) assert.equal(await verifyGitHelperToken(bad, db), null, bad)
})

test('no database lookup for a token that fails its signature', async () => {
  let lookups = 0
  const counting = async (id: string) => (lookups++, { id, tokenVersion: 0 })
  await verifyDaemonToken(flipLast(daemonToken(A, 0)), counting)
  await verifyGitHelperToken(flipLast(gitHelperToken(A, 0).token), counting)
  await verifyGitHelperToken(gitHelperToken(A, 0, 0).token, counting)
  assert.equal(lookups, 0)
})

/** The daemon's check (daemon/src/direct.ts checkTicket), minus the nonce bookkeeping. */
const daemonChecks = (ticket: string, token: string) => {
  const [payload = '', signature] = ticket.split('.')
  if (createHmac('sha256', token).update(payload).digest('base64url') !== signature) return null
  const claims = JSON.parse(Buffer.from(payload, 'base64url').toString())
  return claims.s === token.slice(0, token.lastIndexOf('.')) && claims.e > Date.now() ? claims.t : null
}

test('terminal tickets are keyed to the token the connected daemon holds', () => {
  assert.equal(daemonChecks(terminalTicket(A, 3, 'shell1'), daemonToken(A, 3)), 'shell1')
  assert.equal(daemonChecks(terminalTicket(A, null, 'shell1'), legacyDaemonToken(A)), 'shell1')
  // Not for a daemon on another version, or another sandbox.
  assert.equal(daemonChecks(terminalTicket(A, 2, 'shell1'), daemonToken(A, 3)), null)
  assert.equal(daemonChecks(terminalTicket(A, 3, 'shell1'), daemonToken(B, 3)), null)
  assert.equal(daemonChecks(terminalTicket(A, null, 'shell1'), daemonToken(A, 0)), null)
})
