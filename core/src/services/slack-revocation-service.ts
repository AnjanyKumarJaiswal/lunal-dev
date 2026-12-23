import type { SlackInstallationView } from '@lunal/shared'
import { notFoundError } from '../lib/http-error.js'
import { prisma } from '../lib/prisma.js'
import { slackAuthRevoke, slackAuthTest, SlackError } from '../lib/slack-client.js'
import { decryptSlackBotCredential, toSlackInstallationView } from '../lib/slack.js'
import { requireSlackIntegrationAdmin } from './slack-auth-service.js'

export interface DisconnectSlackResult {
  disconnected: true
  providerRevoked: boolean
  warning: string | null
  installation: SlackInstallationView
}

/**
 * Admin-initiated workspace disconnect. Immediately clears the stored token,
 * transitions status to DISCONNECTED, bumps version, invalidates pending
 * challenges, and audits locally before attempting best-effort Slack revocation.
 */
export const disconnectSlackInstallation = async (input: {
  installationId: string
  actorUserId: string
}): Promise<DisconnectSlackResult> => {
  await requireSlackIntegrationAdmin(input.installationId, input.actorUserId)

  const now = new Date()
  const { installation, botToken } = await prisma.$transaction(async (tx) => {
    const locked = await tx.$queryRaw<{ id: string }[]>`
      SELECT id FROM "SlackInstallation" WHERE "id" = ${input.installationId} FOR UPDATE
    `
    if (!locked[0]) throw notFoundError('Slack installation not found.')

    const admin = await tx.slackIntegrationAdmin.findUnique({
      where: {
        installationId_userId: {
          installationId: input.installationId,
          userId: input.actorUserId,
        },
      },
      select: { id: true },
    })
    if (!admin) throw notFoundError('Slack installation not found.')

    const current = await tx.slackInstallation.findUniqueOrThrow({
      where: { id: input.installationId },
    })

    let token: string | null = null
    if (current.secret) {
      try {
        token = decryptSlackBotCredential(current.id, current.slackTeamId, current.secret).botToken
      } catch {
        // Still disconnect locally even if the stored envelope cannot be decrypted.
      }
    }

    if (current.status === 'DISCONNECTED' && current.secret === null) {
      return { installation: current, botToken: null }
    }

    const updated = await tx.slackInstallation.update({
      where: { id: current.id },
      data: {
        status: 'DISCONNECTED',
        secret: null,
        version: { increment: 1 },
        disconnectedAt: now,
        lastRevokedAt: now,
        lastError: null,
      },
    })

    await tx.slackAccountLinkChallenge.updateMany({
      where: {
        installationId: current.id,
        consumedAt: null,
        invalidatedAt: null,
      },
      data: { invalidatedAt: now },
    })

    await tx.slackOAuthChallenge.updateMany({
      where: {
        installationId: current.id,
        consumedAt: null,
      },
      data: { consumedAt: now },
    })

    await tx.slackAdminAuditEvent.create({
      data: {
        installationId: current.id,
        actorUserId: input.actorUserId,
        action: 'DISCONNECTED',
        metadata: {
          slackTeamId: current.slackTeamId,
          version: updated.version,
          reason: 'admin_disconnect',
        },
      },
    })

    return { installation: updated, botToken: token }
  })

  if (!botToken) {
    return {
      disconnected: true,
      providerRevoked: false,
      warning: null,
      installation: toSlackInstallationView(installation, { isAdmin: true }),
    }
  }

  let providerRevoked = false
  let warning: string | null = null
  try {
    const result = await slackAuthRevoke(botToken)
    providerRevoked = result.revoked
    if (!providerRevoked) {
      warning =
        'Workspace disconnected in Lunal, but Slack did not confirm token revocation. You may also want to uninstall the app in Slack.'
    }
  } catch (error) {
    if (error instanceof SlackError && error.isRevokedToken) {
      // Token is already revoked on Slack's side.
      providerRevoked = true
    } else {
      warning =
        'Workspace disconnected in Lunal, but Slack could not be reached to revoke the token. You may also want to uninstall the app in Slack.'
    }
  }

  if (providerRevoked) {
    await prisma.slackAdminAuditEvent
      .create({
        data: {
          installationId: installation.id,
          actorUserId: input.actorUserId,
          action: 'PROVIDER_REVOKED',
          metadata: {
            slackTeamId: installation.slackTeamId,
            version: installation.version,
          },
        },
      })
      .catch(() => {})
  }

  return {
    disconnected: true,
    providerRevoked,
    warning,
    installation: toSlackInstallationView(installation, { isAdmin: true }),
  }
}

/**
 * Compare-and-swap transition to RECONNECT_REQUIRED when a Slack API call
 * returns a revoked/invalid token error. Never overwrites a freshly reinstalled
 * token whose version has already moved past `expectedVersion`.
 */
export const markSlackInstallationReconnectRequired = async (input: {
  installationId: string
  expectedVersion: number
  reason: string
}): Promise<boolean> => {
  const now = new Date()
  return prisma.$transaction(async (tx) => {
    const res = await tx.slackInstallation.updateMany({
      where: {
        id: input.installationId,
        version: input.expectedVersion,
        status: 'ACTIVE',
      },
      data: {
        status: 'RECONNECT_REQUIRED',
        secret: null,
        version: { increment: 1 },
        lastRevokedAt: now,
        lastError: input.reason,
      },
    })
    if (res.count !== 1) return false

    await tx.slackAccountLinkChallenge.updateMany({
      where: {
        installationId: input.installationId,
        consumedAt: null,
        invalidatedAt: null,
      },
      data: { invalidatedAt: now },
    })

    await tx.slackOAuthChallenge.updateMany({
      where: {
        installationId: input.installationId,
        consumedAt: null,
      },
      data: { consumedAt: now },
    })

    await tx.slackAdminAuditEvent.create({
      data: {
        installationId: input.installationId,
        actorUserId: null,
        action: 'PROVIDER_TOKEN_INVALIDATED',
        metadata: {
          reason: input.reason,
          previousVersion: input.expectedVersion,
          version: input.expectedVersion + 1,
        },
      },
    })

    return true
  })
}

export interface SlackEventCallbackPayload {
  type: 'event_callback'
  team_id?: string
  api_app_id?: string
  event_time?: number
  event?: {
    type?: string
    event_ts?: string
    tokens?: {
      oauth?: unknown
      bot?: unknown
    }
  }
}

export interface SlackEventProcessResult {
  handled: boolean
  action?: 'disconnected' | 'reconnect_required'
  ignored?: string
  duplicate?: boolean
}

const lifecycleEventOrder = (
  payload: SlackEventCallbackPayload,
  credentialInstalledAt: Date | null,
): 'stale' | 'ambiguous' | 'current' => {
  if (!credentialInstalledAt) return 'current'

  const eventTs = payload.event?.event_ts
  if (typeof eventTs === 'string' && /^\d+(?:\.\d+)?$/.test(eventTs)) {
    const eventMs = Number(eventTs) * 1000
    if (Number.isFinite(eventMs) && eventMs > 0) {
      return eventMs < credentialInstalledAt.getTime() ? 'stale' : 'current'
    }
  }

  if (typeof payload.event_time === 'number' && Number.isSafeInteger(payload.event_time) && payload.event_time > 0) {
    const installedMs = credentialInstalledAt.getTime()
    const eventMs = payload.event_time * 1000
    if (eventMs >= installedMs) return 'current'
    return eventMs + 1000 > installedMs ? 'ambiguous' : 'stale'
  }

  return 'stale'
}

/**
 * Processes verified Slack lifecycle events (`app_uninstalled`, `tokens_revoked`)
 * idempotently and scoped to the matching workspace, app ID, and credential timestamp.
 */
export const processSlackLifecycleEvent = async (
  payload: SlackEventCallbackPayload,
): Promise<SlackEventProcessResult> => {
  const slackTeamId = typeof payload.team_id === 'string' ? payload.team_id.trim() : ''
  const eventType = payload.event?.type
  if (!slackTeamId || !eventType) return { handled: false, ignored: 'missing_fields' }

  if (eventType !== 'app_uninstalled' && eventType !== 'tokens_revoked') {
    return { handled: false, ignored: 'unsupported_event' }
  }

  const target = await prisma.slackInstallation.findUnique({ where: { slackTeamId } })
  if (!target) return { handled: false, ignored: 'installation_not_found' }
  if (target.appId && payload.api_app_id && target.appId !== payload.api_app_id) {
    return { handled: false, ignored: 'app_id_mismatch' }
  }

  const botList = payload.event?.tokens?.bot
  const matchesBot = (botUserId: string | null) =>
    Array.isArray(botList) && botList.some((id) => typeof id === 'string' && (!botUserId || id === botUserId))
  if (eventType === 'tokens_revoked' && !matchesBot(target.botUserId)) {
    return { handled: false, ignored: 'non_bot_token' }
  }

  // An integer timestamp can overlap the latest install. Confirm whether Slack
  // still accepts that exact credential, outside the transaction.
  let confirmedRevokedVersion: number | undefined
  if (target.secret && lifecycleEventOrder(payload, target.lastVerifiedAt) === 'ambiguous') {
    const { botToken } = decryptSlackBotCredential(target.id, target.slackTeamId, target.secret)
    try {
      await slackAuthTest(botToken, 1_800)
    } catch (error) {
      if (!(error instanceof SlackError) || !error.isRevokedToken) throw error
      confirmedRevokedVersion = target.version
    }
  }

  const now = new Date()
  return prisma.$transaction(async (tx) => {
    const locked = await tx.$queryRaw<{ id: string }[]>`
      SELECT id FROM "SlackInstallation" WHERE "id" = ${target.id} FOR UPDATE
    `
    if (!locked[0]) return { handled: false, ignored: 'installation_not_found' }

    const current = await tx.slackInstallation.findUniqueOrThrow({ where: { id: target.id } })

    if (current.appId && payload.api_app_id && current.appId !== payload.api_app_id) {
      return { handled: false, ignored: 'app_id_mismatch' }
    }

    const order = lifecycleEventOrder(payload, current.lastVerifiedAt)
    if (order === 'stale' || (order === 'ambiguous' && current.secret && current.version !== confirmedRevokedVersion)) {
      return { handled: false, ignored: 'stale_event' }
    }

    if (eventType === 'app_uninstalled') {
      if (current.status === 'DISCONNECTED' && current.secret === null) {
        return { handled: true, duplicate: true }
      }

      const updated = await tx.slackInstallation.update({
        where: { id: current.id },
        data: {
          status: 'DISCONNECTED',
          secret: null,
          version: { increment: 1 },
          disconnectedAt: now,
          lastRevokedAt: now,
          lastError: 'app_uninstalled',
        },
      })

      await tx.slackAccountLinkChallenge.updateMany({
        where: {
          installationId: current.id,
          consumedAt: null,
          invalidatedAt: null,
        },
        data: { invalidatedAt: now },
      })

      await tx.slackOAuthChallenge.updateMany({
        where: {
          installationId: current.id,
          consumedAt: null,
        },
        data: { consumedAt: now },
      })

      await tx.slackAdminAuditEvent.create({
        data: {
          installationId: current.id,
          actorUserId: null,
          action: 'DISCONNECTED',
          metadata: {
            slackTeamId: current.slackTeamId,
            reason: 'app_uninstalled',
            version: updated.version,
          },
        },
      })

      return { handled: true, action: 'disconnected' }
    }

    // tokens_revoked: only revoke workspace bot access when bot tokens are listed.
    if (!matchesBot(current.botUserId)) {
      return { handled: false, ignored: 'non_bot_token' }
    }

    if (current.status !== 'ACTIVE' && current.secret === null) {
      return { handled: true, duplicate: true }
    }

    const updated = await tx.slackInstallation.update({
      where: { id: current.id },
      data: {
        status: 'RECONNECT_REQUIRED',
        secret: null,
        version: { increment: 1 },
        lastRevokedAt: now,
        lastError: 'tokens_revoked',
      },
    })

    await tx.slackAccountLinkChallenge.updateMany({
      where: {
        installationId: current.id,
        consumedAt: null,
        invalidatedAt: null,
      },
      data: { invalidatedAt: now },
    })

    await tx.slackOAuthChallenge.updateMany({
      where: {
        installationId: current.id,
        consumedAt: null,
      },
      data: { consumedAt: now },
    })

    await tx.slackAdminAuditEvent.create({
      data: {
        installationId: current.id,
        actorUserId: null,
        action: 'PROVIDER_TOKEN_INVALIDATED',
        metadata: {
          slackTeamId: current.slackTeamId,
          reason: 'tokens_revoked',
          version: updated.version,
        },
      },
    })

    return { handled: true, action: 'reconnect_required' }
  })
}
