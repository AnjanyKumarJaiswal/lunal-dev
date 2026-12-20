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
  const { tokenVersion } = await prisma.sandbox.update({ where: { id: sandboxId }, data: { tokenVersion: { increment: 1 } }, select: { tokenVersion: true } })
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
