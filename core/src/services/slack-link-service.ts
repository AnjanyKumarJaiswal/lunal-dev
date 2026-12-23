import { randomBytes } from 'node:crypto'
import type { SlackIdentityLinkView } from '@lunal/shared'
import { env } from '../config/env.js'
import { badRequest, conflict, notFoundError } from '../lib/http-error.js'
import { prisma } from '../lib/prisma.js'
import { hashSlackChallengeToken, toSlackIdentityLinkView } from '../lib/slack.js'

const LINK_CHALLENGE_TTL_MS = 10 * 60_000

const generateLinkToken = () => randomBytes(32).toString('base64url')

const isUniqueViolation = (error: unknown): boolean =>
  typeof error === 'object' && error !== null && 'code' in error && error.code === 'P2002'

export interface SlackLinkPreviewView {
  installationId: string
  slackTeamId: string
  teamName: string | null
  slackUserId: string
  slackUsername: string | null
  slackDisplayName: string | null
  expiresAt: string
  alreadyLinkedToSelf: boolean
  alreadyLinkedToAnotherAccount: boolean
  viewerAlreadyLinkedInWorkspace: boolean
}

export type CreateSlackLinkChallengeResult =
  | { ok: true; linkUrl: string; expiresAt: string }
  | { ok: false; reason: 'not_installed' | 'reconnect_required' | 'disconnected' }

/**
 * Issues a short-lived, single-use account-link challenge for a verified Slack
 * user in an active workspace installation. Stores only the SHA-256 token hash
 * and never logs the raw token.
 */
export const createSlackLinkChallenge = async (input: {
  slackTeamId: string
  slackUserId: string
  slackUsername?: string | null
  slackDisplayName?: string | null
}): Promise<CreateSlackLinkChallengeResult> => {
  const installation = await prisma.slackInstallation.findUnique({
    where: { slackTeamId: input.slackTeamId },
    select: { id: true, slackTeamId: true, status: true, version: true },
  })
  if (!installation) return { ok: false, reason: 'not_installed' }
  if (installation.status === 'RECONNECT_REQUIRED') return { ok: false, reason: 'reconnect_required' }
  if (installation.status !== 'ACTIVE') return { ok: false, reason: 'disconnected' }

  const rawToken = generateLinkToken()
  const tokenHash = hashSlackChallengeToken(rawToken)
  const expiresAt = new Date(Date.now() + LINK_CHALLENGE_TTL_MS)

  await prisma.slackAccountLinkChallenge.create({
    data: {
      tokenHash,
      installationId: installation.id,
      slackTeamId: installation.slackTeamId,
      slackUserId: input.slackUserId,
      slackUsername: input.slackUsername ?? null,
      slackDisplayName: input.slackDisplayName ?? null,
      installationVersion: installation.version,
      expiresAt,
    },
  })

  const webOrigin = env.WEB_ORIGINS[0]!.replace(/\/+$/, '')
  return {
    ok: true,
    linkUrl: `${webOrigin}/slack/link?token=${encodeURIComponent(rawToken)}`,
    expiresAt: expiresAt.toISOString(),
  }
}

const assertChallengeUsable = (
  challenge: {
    consumedAt: Date | null
    invalidatedAt: Date | null
    expiresAt: Date
    installationVersion: number
  } | null,
  installation: { status: string; version: number } | null,
  now: Date,
) => {
  if (!challenge || !installation) {
    throw badRequest('link_challenge_invalid', 'This Slack link is invalid or has already been used.')
  }
  if (challenge.consumedAt || challenge.invalidatedAt) {
    throw conflict('link_challenge_invalid', 'This Slack link has already been used or invalidated. Run /lunal link again.')
  }
  if (challenge.expiresAt <= now) {
    throw conflict('link_challenge_expired', 'This Slack link has expired. Run /lunal link again.')
  }
  if (installation.status !== 'ACTIVE' || installation.version !== challenge.installationVersion) {
    throw conflict(
      'link_challenge_stale',
      'This workspace connection changed after the link was created. Run /lunal link again.',
    )
  }
}

/**
 * Strictly read-only preview for `/slack/link`. Never consumes the challenge,
 * links an account, or discloses another Lunal user's identity.
 */
export const previewSlackLinkChallenge = async (input: {
  token: string
  viewerUserId: string
}): Promise<SlackLinkPreviewView> => {
  const now = new Date()
  const tokenHash = hashSlackChallengeToken(input.token)
  const challenge = await prisma.slackAccountLinkChallenge.findUnique({
    where: { tokenHash },
    include: {
      installation: {
        select: { id: true, slackTeamId: true, teamName: true, status: true, version: true },
      },
    },
  })

  assertChallengeUsable(challenge, challenge?.installation ?? null, now)
  const usable = challenge!

  const [existingBySlack, existingByViewer] = await Promise.all([
    prisma.slackIdentityLink.findUnique({
      where: {
        slackTeamId_slackUserId: {
          slackTeamId: usable.slackTeamId,
          slackUserId: usable.slackUserId,
        },
      },
      select: { userId: true, status: true },
    }),
    prisma.slackIdentityLink.findUnique({
      where: {
        installationId_userId: {
          installationId: usable.installationId,
          userId: input.viewerUserId,
        },
      },
      select: { slackUserId: true, status: true },
    }),
  ])

  const activeSlackOwner = existingBySlack?.status === 'ACTIVE' ? existingBySlack.userId : null
  const alreadyLinkedToSelf = activeSlackOwner === input.viewerUserId
  const alreadyLinkedToAnotherAccount = activeSlackOwner !== null && activeSlackOwner !== input.viewerUserId
  const viewerAlreadyLinkedInWorkspace =
    existingByViewer?.status === 'ACTIVE' && existingByViewer.slackUserId !== usable.slackUserId

  return {
    installationId: usable.installation.id,
    slackTeamId: usable.installation.slackTeamId,
    teamName: usable.installation.teamName,
    slackUserId: usable.slackUserId,
    slackUsername: usable.slackUsername,
    slackDisplayName: usable.slackDisplayName,
    expiresAt: usable.expiresAt.toISOString(),
    alreadyLinkedToSelf,
    alreadyLinkedToAnotherAccount,
    viewerAlreadyLinkedInWorkspace,
  }
}

/**
 * Atomically consumes a link challenge and explicitly binds the Slack user to
 * the authenticated Lunal caller. Never auto-matches accounts by email.
 */
export const confirmSlackLinkChallenge = async (input: {
  token: string
  userId: string
}): Promise<SlackIdentityLinkView> => {
  const now = new Date()
  const tokenHash = hashSlackChallengeToken(input.token)

  try {
    const link = await prisma.$transaction(async (tx) => {
      const challenge = await tx.slackAccountLinkChallenge.findUnique({
        where: { tokenHash },
        select: {
          id: true,
          installationId: true,
          slackTeamId: true,
          slackUserId: true,
          slackUsername: true,
          slackDisplayName: true,
          installationVersion: true,
          consumedAt: true,
          invalidatedAt: true,
          expiresAt: true,
        },
      })
      if (!challenge) {
        throw badRequest('link_challenge_invalid', 'This Slack link is invalid or has already been used.')
      }

      // Lock the installation row to serialize against reinstalls, disconnects, and concurrent confirms.
      const locked = await tx.$queryRaw<{ id: string; slackTeamId: string; status: string; version: number }[]>`
        SELECT id, "slackTeamId", status, version
        FROM "SlackInstallation"
        WHERE "id" = ${challenge.installationId}
        FOR UPDATE
      `
      const installation = locked[0] ?? null
      assertChallengeUsable(challenge, installation, now)

      const consumed = await tx.slackAccountLinkChallenge.updateMany({
        where: {
          id: challenge.id,
          consumedAt: null,
          invalidatedAt: null,
          expiresAt: { gt: now },
          installationVersion: installation!.version,
        },
        data: { consumedAt: now },
      })
      if (consumed.count !== 1) {
        throw conflict('link_challenge_invalid', 'This Slack link has already been used or invalidated. Run /lunal link again.')
      }

      const [existingBySlack, existingByUser] = await Promise.all([
        tx.slackIdentityLink.findUnique({
          where: {
            slackTeamId_slackUserId: {
              slackTeamId: challenge.slackTeamId,
              slackUserId: challenge.slackUserId,
            },
          },
        }),
        tx.slackIdentityLink.findUnique({
          where: {
            installationId_userId: {
              installationId: challenge.installationId,
              userId: input.userId,
            },
          },
        }),
      ])

      if (existingBySlack && existingBySlack.status === 'ACTIVE' && existingBySlack.userId !== input.userId) {
        throw conflict(
          'slack_identity_already_linked',
          'This Slack account is already linked to another Lunal account.',
        )
      }

      if (existingByUser && existingByUser.status === 'ACTIVE' && existingByUser.slackUserId !== challenge.slackUserId) {
        throw conflict(
          'workspace_already_linked',
          'Your Lunal account is already linked to another Slack user in this workspace. Unlink it first.',
        )
      }

      let saved
      if (existingBySlack && existingBySlack.userId === input.userId) {
        saved = await tx.slackIdentityLink.update({
          where: { id: existingBySlack.id },
          data: {
            slackDisplayName: challenge.slackDisplayName ?? existingBySlack.slackDisplayName,
            slackUsername: challenge.slackUsername ?? existingBySlack.slackUsername,
            status: 'ACTIVE',
            version: { increment: 1 },
            linkedAt: now,
            unlinkedAt: null,
          },
        })
      } else if (existingBySlack) {
        // Previously UNLINKED row from another user: clear any private environment default
        // and remove any unlinked placeholder for the new user before transferring ownership.
        if (existingByUser && existingByUser.id !== existingBySlack.id) {
          await tx.slackIdentityLink.delete({ where: { id: existingByUser.id } })
        }
        saved = await tx.slackIdentityLink.update({
          where: { id: existingBySlack.id },
          data: {
            userId: input.userId,
            slackDisplayName: challenge.slackDisplayName,
            slackUsername: challenge.slackUsername,
            status: 'ACTIVE',
            version: { increment: 1 },
            defaultEnvironmentId: null,
            linkedAt: now,
            unlinkedAt: null,
          },
        })
      } else if (existingByUser) {
        saved = await tx.slackIdentityLink.update({
          where: { id: existingByUser.id },
          data: {
            slackUserId: challenge.slackUserId,
            slackDisplayName: challenge.slackDisplayName,
            slackUsername: challenge.slackUsername,
            status: 'ACTIVE',
            version: { increment: 1 },
            linkedAt: now,
            unlinkedAt: null,
          },
        })
      } else {
        saved = await tx.slackIdentityLink.create({
          data: {
            installationId: challenge.installationId,
            slackTeamId: challenge.slackTeamId,
            slackUserId: challenge.slackUserId,
            slackDisplayName: challenge.slackDisplayName,
            slackUsername: challenge.slackUsername,
            userId: input.userId,
            status: 'ACTIVE',
            version: 1,
            linkedAt: now,
          },
        })
      }

      // Retire any other outstanding link challenges for this Slack identity.
      await tx.slackAccountLinkChallenge.updateMany({
        where: {
          installationId: challenge.installationId,
          slackUserId: challenge.slackUserId,
          id: { not: challenge.id },
          consumedAt: null,
          invalidatedAt: null,
        },
        data: { invalidatedAt: now },
      })

      return saved
    })

    return toSlackIdentityLinkView(link)
  } catch (error) {
    if (isUniqueViolation(error)) {
      throw conflict(
        'slack_identity_already_linked',
        'This Slack account is already linked to another Lunal account.',
      )
    }
    throw error
  }
}

/**
 * Unlinks ONLY the calling user's Slack identity in a workspace, bumps link
 * version, and invalidates any pending link challenges for that Slack identity.
 */
export const unlinkSlackIdentity = async (input: {
  installationId: string
  userId: string
}): Promise<SlackIdentityLinkView> => {
  const now = new Date()
  const updated = await prisma.$transaction(async (tx) => {
    const locked = await tx.$queryRaw<{ id: string }[]>`
      SELECT id FROM "SlackInstallation" WHERE "id" = ${input.installationId} FOR UPDATE
    `
    if (!locked[0]) throw notFoundError('Slack installation not found.')

    const link = await tx.slackIdentityLink.findUnique({
      where: {
        installationId_userId: {
          installationId: input.installationId,
          userId: input.userId,
        },
      },
    })
    if (!link || link.status !== 'ACTIVE') {
      throw notFoundError('No active Slack account link found for this workspace.')
    }

    const saved = await tx.slackIdentityLink.update({
      where: { id: link.id },
      data: {
        status: 'UNLINKED',
        version: { increment: 1 },
        unlinkedAt: now,
      },
    })

    await tx.slackAccountLinkChallenge.updateMany({
      where: {
        installationId: input.installationId,
        slackUserId: link.slackUserId,
        consumedAt: null,
        invalidatedAt: null,
      },
      data: { invalidatedAt: now },
    })

    return saved
  })

  return toSlackIdentityLinkView(updated)
}
