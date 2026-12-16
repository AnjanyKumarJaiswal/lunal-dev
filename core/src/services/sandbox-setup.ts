import { createHash } from 'node:crypto'
import type { Sandbox } from '../generated/prisma/client.js'
import { prisma } from '../lib/prisma.js'

/**
 * What's already done in a sandbox, kept on its row (so it outlives a core
 * deploy): a message reads it with the sandbox and skips those checks, instead
 * of asking the sandbox each time. Flat keys, merged in one statement.
 */
export type SandboxSetup = Record<string, string | boolean>

export const setupOf = (sandbox: Pick<Sandbox, 'setup'> | null | undefined): SandboxSetup =>
  sandbox?.setup && typeof sandbox.setup === 'object' && !Array.isArray(sandbox.setup) ? (sandbox.setup as SandboxSetup) : {}

/** Notes steps done in the sandbox. Never fails the caller: the next message checks again. */
export const markSetup = (sandboxId: string, done: SandboxSetup) =>
  prisma.$executeRaw`UPDATE "Sandbox" SET "setup" = COALESCE("setup", '{}'::jsonb) || ${JSON.stringify(done)}::jsonb WHERE "id" = ${sandboxId}`.catch(
    (error: unknown) => console.warn('[sandbox] setup not noted', sandboxId, error),
  )

/** A short, one-way key for something that may hold secrets (an install check command). */
export const setupKey = (value: string) => createHash('sha256').update(value).digest('hex').slice(0, 16)
