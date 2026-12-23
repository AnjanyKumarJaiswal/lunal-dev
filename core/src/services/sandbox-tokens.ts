import { setLegacyDeployTime } from '../lib/crypto.js'
import { prisma } from '../lib/prisma.js'
import { disconnectDaemon, raiseTokenFloor } from './daemon-gateway.js'

/*
 * The generation of a sandbox's tokens (Sandbox.tokenVersion; see the token
 * formats in lib/crypto.ts). Every daemon and git-helper token carries the
 * version it was issued at, and is only accepted while it's still current.
 */

/** The sandbox's current token version. */
export const currentTokenVersion = async (sandboxId: string) =>
  (await prisma.sandbox.findUniqueOrThrow({ where: { id: sandboxId }, select: { tokenVersion: true } })).tokenVersion

/**
 * Moves the sandbox to a new token version, so tokens issued before stop
 * working, including for a daemon whose hello is being checked right now.
 * Returns the new version.
 */
export const bumpTokenVersion = async (sandboxId: string) => {
  const { tokenVersion } = await prisma.sandbox.update({
    where: { id: sandboxId },
    data: { tokenVersion: { increment: 1 } },
    select: { tokenVersion: true },
  })
  raiseTokenFloor(sandboxId, tokenVersion)
  return tokenVersion
}

/**
 * Revokes every token issued for the sandbox: its daemon's and its git
 * helper's. The connected daemon is dropped (and exits); the next use starts
 * a new one with a fresh token (daemon-service.ts), and the next agent run or
 * terminal sets git up again with one (git-login.ts).
 */
export const revokeSandboxTokens = async (sandboxId: string) => {
  const version = await bumpTokenVersion(sandboxId)
  disconnectDaemon(sandboxId, 'tokens revoked')
  return version
}

/** The migration that brought token versions in: when it was applied is when they were deployed. */
const TOKEN_VERSION_MIGRATION = '20261219180000_sandbox_token_version'

/**
 * Sets when legacy daemon tokens stop being taken: a week after the deploy
 * that brought token versions in, read from when its migration was applied,
 * so every instance and every restart agrees. Where that can't be read (a
 * database set up without migrations), the cutoff stays a week from startup.
 */
export const loadLegacyTokenCutoff = async () => {
  try {
    const rows = await prisma.$queryRaw<{ finished_at: Date | null }[]>`
      SELECT finished_at FROM "_prisma_migrations" WHERE migration_name = ${TOKEN_VERSION_MIGRATION} AND rolled_back_at IS NULL`
    const deployedAt = rows[0]?.finished_at
    if (deployedAt) return setLegacyDeployTime(deployedAt.getTime())
    console.warn('[tokens] token version migration not recorded; legacy daemon tokens end a week from startup')
  } catch (error) {
    console.warn('[tokens] could not read the migration history; legacy daemon tokens end a week from startup', error)
  }
}
