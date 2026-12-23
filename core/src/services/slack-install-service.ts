import { randomBytes, randomUUID } from 'node:crypto'
import type { SlackInstallationView } from '@lunal/shared'
import type { Prisma } from '../generated/prisma/client.js'
import { badRequest, conflict, forbidden, HttpError, notFoundError, unauthorized } from '../lib/http-error.js'
import { prisma } from '../lib/prisma.js'
import { exchangeSlackOAuthCode, slackAuthRevoke, slackAuthorizeUrl, SlackError } from '../lib/slack-client.js'
import {
  decryptSlackBotCredential,
  encryptSlackBotCredential,
  getSlackConfig,
  hashSlackChallengeToken,
  normalizeSlackScopes,
  slackCapabilitiesFromScopes,
  slackEnabled,
  toSlackInstallationView,
} from '../lib/slack.js'

const OAUTH_CHALLENGE_TTL_MS = 10 * 60_000

const generateChallengeToken = () => randomBytes(32).toString('base64url')

const isUniqueViolation = (error: unknown): boolean =>
  typeof error === 'object' && error !== null && 'code' in error && error.code === 'P2002'

export const mapSlackClientError = (error: unknown): never => {
  if (!(error instanceof SlackError)) throw error
  if (error.status === 429) {
    throw new HttpError(429, 'slack_rate_limited', 'Slack is rate limiting requests. Try again shortly.')
  }
  if (error.isRevokedToken) {
    throw new HttpError(409, 'slack_reconnect_required', 'Slack access was revoked. An integration admin must reconnect the workspace.')
  }
  if (error.code === 'bad_redirect_uri' || error.code === 'invalid_code' || error.code === 'code_already_used') {
    throw badRequest('slack_oauth_failed', `Slack rejected the authorization code (${error.code}).`)
  }
  throw new HttpError(502, 'slack_error', `Slack returned an error (${error.code}).`)
}

export const assertSlackEnabled = () => {
  getSlackConfig()
}

export interface SlackAdminView {
  userId: string
  slackUserId: string | null
  slackDisplayName: string | null
  slackUsername: string | null
  grantedByUserId: string | null
  createdAt: string
}

const checkReinstallScopeWarnings = (
  installation: { threadContextEnabled: boolean; fileImportEnabled: boolean },
  grantedScopes: readonly string[],
): string[] => {
  const warnings: string[] = []
  const caps = slackCapabilitiesFromScopes(grantedScopes)
  if (installation.threadContextEnabled && !caps.publicChannelHistory && !caps.privateChannelHistory) {
    warnings.push(
      'Thread context is enabled in workspace policy, but neither channels:history nor groups:history was granted. Reauthorize with those scopes to resume thread context import.',
    )
  }
  if (installation.fileImportEnabled && !caps.fileImport) {
    warnings.push(
      'File import is enabled in workspace policy, but files:read was not granted. Reauthorize with files:read to resume file import.',
    )
  }
  return warnings
}

export const startSlackInstall = async (input: {
  userId: string
  sessionId?: string
  installationId?: string
  optionalScopes?: readonly string[]
}): Promise<{ authorizeUrl: string; expiresAt: string }> => {
  assertSlackEnabled()
  if (!input.sessionId) throw unauthorized('Active session required to connect Slack.')

  let installationVersion: number | null = null
  if (input.installationId) {
    const installation = await prisma.slackInstallation.findUnique({
      where: { id: input.installationId },
      select: { version: true },
    })
    if (!installation) throw notFoundError('Slack installation not found.')

    installationVersion = installation.version
    const admin = await prisma.slackIntegrationAdmin.findUnique({
      where: {
        installationId_userId: {
          installationId: input.installationId,
          userId: input.userId,
        },
      },
      select: { id: true },
    })
    if (!admin) {
      throw forbidden('not_integration_admin', 'Only an integration admin can reconnect this Slack workspace.')
    }
  }

  const rawState = generateChallengeToken()
  const stateHash = hashSlackChallengeToken(rawState)
  const expiresAt = new Date(Date.now() + OAUTH_CHALLENGE_TTL_MS)

  await prisma.slackOAuthChallenge.create({
    data: {
      stateHash,
      userId: input.userId,
      sessionId: input.sessionId,
      installationId: input.installationId ?? null,
      installationVersion,
      expiresAt,
    },
  })

  return {
    authorizeUrl: slackAuthorizeUrl(rawState, input.optionalScopes),
    expiresAt: expiresAt.toISOString(),
  }
}

export const completeSlackOAuthCallback = async (input: {
  userId: string
  sessionId?: string
  code: string
  state: string
}): Promise<{ installation: SlackInstallationView; created: boolean; warnings: string[] }> => {
  assertSlackEnabled()
  if (!input.sessionId) throw unauthorized('Active session required to complete Slack authorization.')

  const now = new Date()
  const stateHash = hashSlackChallengeToken(input.state)

  // Atomically consume the single-use challenge before calling Slack so
  // concurrent replays, wrong users, wrong sessions, and expired states fail fast.
  const challenge = await prisma.$transaction(async (tx) => {
    const consumed = await tx.slackOAuthChallenge.updateMany({
      where: {
        stateHash,
        userId: input.userId,
        sessionId: input.sessionId,
        consumedAt: null,
        expiresAt: { gt: now },
      },
      data: { consumedAt: now },
    })
    if (consumed.count !== 1) return null
    return tx.slackOAuthChallenge.findUnique({
      where: { stateHash },
      select: { installationId: true, installationVersion: true },
    })
  })

  if (!challenge) {
    throw badRequest('invalid_oauth_state', 'Slack authorization session is invalid or expired. Try connecting again.')
  }

  let oauth
  try {
    oauth = await exchangeSlackOAuthCode(input.code)
  } catch (error) {
    return mapSlackClientError(error)
  }

  if (oauth.isEnterpriseInstall || !oauth.team?.id) {
    throw badRequest(
      'enterprise_install_not_supported',
      'Org-wide Slack Enterprise Grid installs are not supported. Install Lunal into a specific workspace instead.',
    )
  }
  if (oauth.tokenType !== 'bot' || !oauth.accessToken) {
    throw badRequest('invalid_slack_token', 'Slack did not return a valid bot token for this installation.')
  }

  const slackTeamId = oauth.team.id
  const grantedScopes = normalizeSlackScopes(oauth.grantedScopes)
  // Capture timestamp after OAuth exchange finishes so an event fired while the
  // exchange was in flight cannot look newer than the freshly installed credential.
  const verifiedAt = new Date()
  const botCredential = {
    botToken: oauth.accessToken,
    teamId: slackTeamId,
    botUserId: oauth.botUserId ?? undefined,
    appId: oauth.appId ?? undefined,
    scope: grantedScopes.join(' '),
    tokenType: 'bot' as const,
  }

  const persistInstallation = () =>
    prisma.$transaction(async (tx) => {
      const existing = await tx.slackInstallation.findUnique({
        where: { slackTeamId },
        select: { id: true },
      })

      if (!existing) {
        if (challenge.installationId) {
          const target = await tx.slackInstallation.findUnique({
            where: { id: challenge.installationId },
            select: { slackTeamId: true },
          })
          if (!target) throw notFoundError('Slack installation not found.')
          throw conflict(
            'workspace_mismatch',
            'The selected Slack workspace does not match the installation being reauthorized.',
          )
        }

        const installationId = randomUUID()
        const secret = encryptSlackBotCredential(installationId, slackTeamId, botCredential)
        const installation = await tx.slackInstallation.create({
          data: {
            id: installationId,
            slackTeamId,
            teamName: oauth.team!.name,
            slackEnterpriseId: oauth.enterprise?.id ?? null,
            appId: oauth.appId,
            botUserId: oauth.botUserId,
            status: 'ACTIVE',
            version: 1,
            policyVersion: 1,
            secret,
            grantedScopes,
            installedByUserId: input.userId,
            lastVerifiedAt: verifiedAt,
          },
        })

        await tx.slackIntegrationAdmin.create({
          data: {
            installationId: installation.id,
            userId: input.userId,
            grantedByUserId: input.userId,
          },
        })

        await tx.slackAdminAuditEvent.create({
          data: {
            installationId: installation.id,
            actorUserId: input.userId,
            targetUserId: input.userId,
            action: 'INSTALLED',
            metadata: { slackTeamId, version: installation.version },
          },
        })

        return { installation, created: true, warnings: [] as string[] }
      }

      // Lock the installation row before checking admin ownership so concurrent
      // admin removals or reinstalls cannot race past this check.
      await tx.$queryRaw`SELECT id FROM "SlackInstallation" WHERE "id" = ${existing.id} FOR UPDATE`

      const current = await tx.slackInstallation.findUnique({
        where: { id: existing.id },
      })
      if (!current) throw notFoundError('Slack installation not found.')

      if (challenge.installationId && challenge.installationId !== current.id) {
        throw conflict(
          'workspace_mismatch',
          'The selected Slack workspace does not match the installation being reauthorized.',
        )
      }

      const admin = await tx.slackIntegrationAdmin.findUnique({
        where: {
          installationId_userId: {
            installationId: current.id,
            userId: input.userId,
          },
        },
        select: { id: true },
      })
      if (!admin) {
        // Never modify the existing workspace installation or call auth.revoke on
        // a rejected reinstall attempt; Slack may share bot grants per app/workspace.
        throw forbidden(
          'not_integration_admin',
          'This Slack workspace is already connected. Ask an existing Lunal integration admin to reconnect it or grant you admin access.',
        )
      }

      if (challenge.installationId !== current.id || challenge.installationVersion !== current.version) {
        throw conflict(
          'stale_slack_installation',
          'This Slack workspace changed after authorization started. Start again from its settings.',
        )
      }

      const secret = encryptSlackBotCredential(current.id, current.slackTeamId, botCredential)
      const warnings = checkReinstallScopeWarnings(current, grantedScopes)
      const installation = await tx.slackInstallation.update({
        where: { id: current.id },
        data: {
          teamName: oauth.team!.name ?? current.teamName,
          slackEnterpriseId: oauth.enterprise?.id ?? current.slackEnterpriseId,
          appId: oauth.appId ?? current.appId,
          botUserId: oauth.botUserId ?? current.botUserId,
          status: 'ACTIVE',
          version: { increment: 1 },
          secret,
          grantedScopes,
          lastVerifiedAt: verifiedAt,
          lastError: null,
          disconnectedAt: null,
        },
      })

      await tx.slackAccountLinkChallenge.updateMany({
        where: {
          installationId: current.id,
          consumedAt: null,
          invalidatedAt: null,
        },
        data: { invalidatedAt: verifiedAt },
      })

      await tx.slackAdminAuditEvent.create({
        data: {
          installationId: current.id,
          actorUserId: input.userId,
          action: 'REINSTALLED',
          metadata: {
            slackTeamId: current.slackTeamId,
            version: installation.version,
            warningCount: warnings.length,
          },
        },
      })

      return { installation, created: false, warnings }
    })

  let result
  try {
    result = await persistInstallation()
  } catch (error) {
    // Concurrent first-install callbacks race on the unique slackTeamId index.
    // Retry once so the loser sees the committed row and runs the admin check.
    if (isUniqueViolation(error)) {
      result = await persistInstallation()
    } else {
      throw error
    }
  }

  return {
    installation: toSlackInstallationView(result.installation, { isAdmin: true }),
    created: result.created,
    warnings: result.warnings,
  }
}

export const listSlackInstallationAdmins = async (
  installationId: string,
  actorUserId: string,
): Promise<SlackAdminView[]> => {
  const installation = await prisma.slackInstallation.findUnique({
    where: { id: installationId },
    select: { id: true },
  })
  if (!installation) throw notFoundError('Slack installation not found.')

  const callerAdmin = await prisma.slackIntegrationAdmin.findUnique({
    where: { installationId_userId: { installationId, userId: actorUserId } },
    select: { id: true },
  })
  if (!callerAdmin) {
    throw forbidden('not_integration_admin', 'Only an integration admin can view workspace admins.')
  }

  const [admins, links] = await Promise.all([
    prisma.slackIntegrationAdmin.findMany({
      where: { installationId },
      orderBy: { createdAt: 'asc' },
      select: {
        userId: true,
        grantedByUserId: true,
        createdAt: true,
      },
    }),
    prisma.slackIdentityLink.findMany({
      where: { installationId, status: 'ACTIVE' },
      select: {
        userId: true,
        slackUserId: true,
        slackDisplayName: true,
        slackUsername: true,
      },
    }),
  ])

  const linkByUser = new Map(links.map((link) => [link.userId, link]))

  return admins.map((admin) => {
    const link = linkByUser.get(admin.userId)
    return {
      userId: admin.userId,
      slackUserId: link?.slackUserId ?? null,
      slackDisplayName: link?.slackDisplayName ?? null,
      slackUsername: link?.slackUsername ?? null,
      grantedByUserId: admin.grantedByUserId,
      createdAt: admin.createdAt.toISOString(),
    }
  })
}

export const grantSlackIntegrationAdmin = async (input: {
  installationId: string
  actorUserId: string
  targetUserId: string
}): Promise<SlackAdminView> =>
  prisma.$transaction(async (tx) => {
    const locked = await tx.$queryRaw<{ id: string; slackTeamId: string }[]>`
      SELECT id, "slackTeamId" FROM "SlackInstallation" WHERE "id" = ${input.installationId} FOR UPDATE
    `
    const installation = locked[0]
    if (!installation) throw notFoundError('Slack installation not found.')

    const callerAdmin = await tx.slackIntegrationAdmin.findUnique({
      where: { installationId_userId: { installationId: input.installationId, userId: input.actorUserId } },
      select: { id: true },
    })
    if (!callerAdmin) {
      throw forbidden('not_integration_admin', 'Only an integration admin can manage workspace admins.')
    }

    // Require an active Slack identity link in this workspace so an admin cannot
    // attach unconsented Lunal users or probe/disclose arbitrary user profiles.
    const targetLink = await tx.slackIdentityLink.findUnique({
      where: {
        installationId_userId: {
          installationId: input.installationId,
          userId: input.targetUserId,
        },
      },
      include: {
        user: {
          select: { id: true, blocked: true, emailVerified: true },
        },
      },
    })
    if (!targetLink || targetLink.status !== 'ACTIVE') {
      throw notFoundError('Target user must have an active Slack link in this workspace before being granted admin access.')
    }
    if (targetLink.user.blocked || !targetLink.user.emailVerified) {
      throw badRequest('target_user_ineligible', 'Target user is not eligible for integration admin access.')
    }

    const existing = await tx.slackIntegrationAdmin.findUnique({
      where: { installationId_userId: { installationId: input.installationId, userId: targetLink.user.id } },
    })
    if (existing) {
      return {
        userId: targetLink.user.id,
        slackUserId: targetLink.slackUserId,
        slackDisplayName: targetLink.slackDisplayName,
        slackUsername: targetLink.slackUsername,
        grantedByUserId: existing.grantedByUserId,
        createdAt: existing.createdAt.toISOString(),
      }
    }

    const created = await tx.slackIntegrationAdmin.create({
      data: {
        installationId: input.installationId,
        userId: targetLink.user.id,
        grantedByUserId: input.actorUserId,
      },
    })

    await tx.slackAdminAuditEvent.create({
      data: {
        installationId: input.installationId,
        actorUserId: input.actorUserId,
        targetUserId: targetLink.user.id,
        action: 'ADMIN_GRANTED',
        metadata: { slackTeamId: installation.slackTeamId },
      },
    })

    return {
      userId: targetLink.user.id,
      slackUserId: targetLink.slackUserId,
      slackDisplayName: targetLink.slackDisplayName,
      slackUsername: targetLink.slackUsername,
      grantedByUserId: created.grantedByUserId,
      createdAt: created.createdAt.toISOString(),
    }
  })

export const removeSlackIntegrationAdmin = async (input: {
  installationId: string
  actorUserId: string
  targetUserId: string
}): Promise<void> => {
  await prisma.$transaction(async (tx) => {
    const locked = await tx.$queryRaw<{ id: string; slackTeamId: string; status: string }[]>`
      SELECT id, "slackTeamId", status FROM "SlackInstallation" WHERE "id" = ${input.installationId} FOR UPDATE
    `
    const installation = locked[0]
    if (!installation) throw notFoundError('Slack installation not found.')

    const callerAdmin = await tx.slackIntegrationAdmin.findUnique({
      where: { installationId_userId: { installationId: input.installationId, userId: input.actorUserId } },
      select: { id: true },
    })
    if (!callerAdmin) {
      throw forbidden('not_integration_admin', 'Only an integration admin can manage workspace admins.')
    }

    const targetAdmin = await tx.slackIntegrationAdmin.findUnique({
      where: { installationId_userId: { installationId: input.installationId, userId: input.targetUserId } },
      select: { id: true },
    })
    if (!targetAdmin) throw notFoundError('Integration admin not found.')

    const adminCount = await tx.slackIntegrationAdmin.count({
      where: { installationId: input.installationId },
    })
    if (adminCount <= 1) {
      throw conflict(
        'cannot_remove_last_admin',
        'Cannot remove the last integration admin from this workspace installation. Grant another admin first.',
      )
    }

    await tx.slackIntegrationAdmin.delete({
      where: { id: targetAdmin.id },
    })

    await tx.slackAdminAuditEvent.create({
      data: {
        installationId: input.installationId,
        actorUserId: input.actorUserId,
        targetUserId: input.targetUserId,
        action: 'ADMIN_REVOKED',
        metadata: { slackTeamId: installation.slackTeamId },
      },
    })
  })
}

/**
 * Disconnects any Slack installations that would be left with zero admins when
 * `userId` is deleted, wiping stored credentials and invalidating pending
 * challenges. Returns decrypted bot tokens for best-effort revocation after commit.
 */
export const detachSlackAdminBeforeUserDelete = async (
  tx: Prisma.TransactionClient,
  userId: string,
): Promise<string[]> => {
  const memberships = await tx.slackIntegrationAdmin.findMany({
    where: { userId },
    select: { installationId: true },
    orderBy: { installationId: 'asc' },
  })
  if (memberships.length === 0) return []

  const now = new Date()
  const tokensToRevoke: string[] = []

  for (const { installationId } of memberships) {
    const locked = await tx.$queryRaw<{
      id: string
      slackTeamId: string
      status: string
      secret: string | null
    }[]>`
      SELECT id, "slackTeamId", status, secret
      FROM "SlackInstallation"
      WHERE "id" = ${installationId}
      FOR UPDATE
    `
    const installation = locked[0]
    if (!installation) continue

    const otherAdminCount = await tx.slackIntegrationAdmin.count({
      where: {
        installationId,
        userId: { not: userId },
      },
    })
    if (otherAdminCount > 0) continue

    if (installation.secret) {
      try {
        tokensToRevoke.push(
          decryptSlackBotCredential(installation.id, installation.slackTeamId, installation.secret).botToken,
        )
      } catch {
        // Best-effort token extraction; still disconnect the installation locally.
      }
    }

    if (installation.status !== 'DISCONNECTED' || installation.secret !== null) {
      await tx.slackInstallation.update({
        where: { id: installationId },
        data: {
          status: 'DISCONNECTED',
          secret: null,
          version: { increment: 1 },
          disconnectedAt: now,
          lastRevokedAt: now,
          lastError: 'last_admin_deleted',
        },
      })

      await tx.slackAccountLinkChallenge.updateMany({
        where: {
          installationId,
          consumedAt: null,
          invalidatedAt: null,
        },
        data: { invalidatedAt: now },
      })

      await tx.slackOAuthChallenge.updateMany({
        where: {
          installationId,
          consumedAt: null,
        },
        data: { consumedAt: now },
      })

      await tx.slackAdminAuditEvent.create({
        data: {
          installationId,
          actorUserId: null,
          targetUserId: null,
          action: 'DISCONNECTED',
          metadata: {
            slackTeamId: installation.slackTeamId,
            reason: 'last_admin_deleted',
          },
        },
      })
    }
  }

  return tokensToRevoke
}

export const revokeSlackTokensBestEffort = async (tokens: readonly string[]): Promise<void> => {
  if (!slackEnabled || tokens.length === 0) return
  await Promise.all(
    tokens.map((token) =>
      slackAuthRevoke(token).catch(() => {
        // Local disconnect is already committed; provider revocation is best effort.
      }),
    ),
  )
}

/**
 * Deletes a user while atomically disconnecting any Slack installations for
 * which they were the sole integration admin.
 */
export const deleteUserWithSlackCleanup = async (
  where: { id: string } | { clerkId: string },
): Promise<void> => {
  const tokensToRevoke = await prisma.$transaction(async (tx) => {
    const user = await tx.user.findUnique({ where, select: { id: true } })
    if (!user) return []
    const tokens = await detachSlackAdminBeforeUserDelete(tx, user.id)
    await tx.user.deleteMany({ where: { id: user.id } })
    return tokens
  })
  await revokeSlackTokensBestEffort(tokensToRevoke)
}

/** Operator-only recovery after verifying the replacement admin out of band. */
export const recoverOrphanedSlackInstallation = async (slackTeamId: string, userId: string): Promise<void> => {
  await prisma.$transaction(async (tx) => {
    const [installation] = await tx.$queryRaw<{ id: string; status: string; lastError: string | null }[]>`
      SELECT id, status, "lastError" FROM "SlackInstallation" WHERE "slackTeamId" = ${slackTeamId} FOR UPDATE
    `
    if (!installation) throw notFoundError('Slack installation not found.')
    const installationId = installation.id
    const adminCount = await tx.slackIntegrationAdmin.count({ where: { installationId } })
    if (installation.status !== 'DISCONNECTED' || installation.lastError !== 'last_admin_deleted' || adminCount !== 0) {
      throw conflict('slack_installation_not_orphaned', 'Only a disconnected workspace whose last admin was deleted can be recovered.')
    }

    const user = await tx.user.findUnique({ where: { id: userId }, select: { blocked: true, emailVerified: true } })
    if (!user || user.blocked || !user.emailVerified) {
      throw badRequest('slack_admin_ineligible', 'The replacement admin must have an eligible Lunal account.')
    }

    await tx.slackIntegrationAdmin.create({ data: { installationId, userId } })
    await tx.slackAdminAuditEvent.create({
      data: {
        installationId,
        targetUserId: userId,
        action: 'ADMIN_GRANTED',
        metadata: { reason: 'operator_orphan_recovery' },
      },
    })
  })
}
