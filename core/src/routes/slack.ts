import { Router } from 'express'
import { z } from 'zod'
import { SLACK_OPTIONAL_BOT_SCOPES } from '../lib/slack.js'
import { requireAuth } from '../middleware/auth.js'
import {
  assertSlackEnabled,
  completeSlackOAuthCallback,
  grantSlackIntegrationAdmin,
  listSlackInstallationAdmins,
  removeSlackIntegrationAdmin,
  startSlackInstall,
} from '../services/slack-install-service.js'
import {
  confirmSlackLinkChallenge,
  previewSlackLinkChallenge,
  unlinkSlackIdentity,
} from '../services/slack-link-service.js'
import {
  deleteSlackChannelRule,
  getSlackInstallationDetail,
  getSlackOverview,
  listAvailableSlackChannels,
  updatePersonalSlackLinkDefaults,
  updateSlackWorkspacePolicy,
  upsertSlackChannelRule,
} from '../services/slack-policy-service.js'
import { disconnectSlackInstallation } from '../services/slack-revocation-service.js'

const idParamSchema = z.object({ id: z.string().min(1).max(128) })
const channelParamSchema = z.object({
  id: z.string().min(1).max(128),
  channelId: z.string().regex(/^[CG][A-Za-z0-9_-]{3,40}$/),
})
const outputModeSchema = z.enum(['STATUS_AND_LINK', 'SUMMARY'])
const slackUserIdSchema = z.string().trim().regex(/^[A-Za-z0-9_-]{2,64}$/)

export const slackRouter = Router()
slackRouter.use(requireAuth)

const optionalScopeSchema = z.enum(SLACK_OPTIONAL_BOT_SCOPES)

/**
 * Overview of Slack availability and workspaces where the caller is an admin or
 * actively linked. Safe to call even when Slack is disabled or unconfigured.
 */
slackRouter.get('/', async (req, res) => {
  const data = await getSlackOverview(req.user!.id)
  res.json({ data })
})

/** Starts a workspace install or authorized reinstall OAuth flow. */
slackRouter.post('/install/start', async (req, res) => {
  assertSlackEnabled()
  const body = z
    .object({
      installationId: z.string().min(1).max(128).optional(),
      optionalScopes: z.array(optionalScopeSchema).max(SLACK_OPTIONAL_BOT_SCOPES.length).optional(),
    })
    .parse(req.body ?? {})

  const data = await startSlackInstall({
    userId: req.user!.id,
    sessionId: req.sessionId,
    installationId: body.installationId,
    optionalScopes: body.optionalScopes,
  })
  res.json({ data })
})

/** Completes the Slack OAuth callback using the single-use session-bound challenge. */
slackRouter.post('/callback', async (req, res) => {
  assertSlackEnabled()
  const { code, state } = z
    .object({
      code: z.string().min(1).max(2048),
      state: z.string().min(1).max(512),
    })
    .parse(req.body)

  const data = await completeSlackOAuthCallback({
    userId: req.user!.id,
    sessionId: req.sessionId,
    code,
    state,
  })
  res.json({ data })
})

/** Lists integration admins for a workspace installation (admin-only). */
slackRouter.get('/installations/:id/admins', async (req, res) => {
  assertSlackEnabled()
  const { id } = z.object({ id: z.string().min(1).max(128) }).parse(req.params)
  const data = await listSlackInstallationAdmins(id, req.user!.id)
  res.json({ data })
})

/** Grants integration admin ownership to another Lunal user (admin-only). */
slackRouter.post('/installations/:id/admins', async (req, res) => {
  assertSlackEnabled()
  const { id } = z.object({ id: z.string().min(1).max(128) }).parse(req.params)
  const { userId } = z.object({ userId: z.string().min(1).max(128) }).parse(req.body)
  const data = await grantSlackIntegrationAdmin({
    installationId: id,
    actorUserId: req.user!.id,
    targetUserId: userId,
  })
  res.status(201).json({ data })
})

/** Removes an integration admin from a workspace installation (admin-only, never the last admin). */
slackRouter.delete('/installations/:id/admins/:userId', async (req, res) => {
  assertSlackEnabled()
  const { id, userId } = z
    .object({
      id: z.string().min(1).max(128),
      userId: z.string().min(1).max(128),
    })
    .parse(req.params)
  await removeSlackIntegrationAdmin({
    installationId: id,
    actorUserId: req.user!.id,
    targetUserId: userId,
  })
  res.status(204).end()
})

/** Read-only preview of a personal Slack account-link challenge (never consumes or links). */
slackRouter.get('/link/preview', async (req, res) => {
  assertSlackEnabled()
  const { token } = z.object({ token: z.string().min(1).max(512) }).parse(req.query)
  const data = await previewSlackLinkChallenge({
    token,
    viewerUserId: req.user!.id,
  })
  res.json({ data })
})

/** Explicitly confirms and consumes a personal Slack account-link challenge for the caller. */
slackRouter.post('/link/confirm', async (req, res) => {
  assertSlackEnabled()
  const { token } = z.object({ token: z.string().min(1).max(512) }).parse(req.body)
  const data = await confirmSlackLinkChallenge({
    token,
    userId: req.user!.id,
  })
  res.json({ data })
})

/** Unlinks only the calling user's Slack identity in a workspace. */
slackRouter.delete('/installations/:id/link', async (req, res) => {
  assertSlackEnabled()
  const { id } = idParamSchema.parse(req.params)
  const data = await unlinkSlackIdentity({
    installationId: id,
    userId: req.user!.id,
  })
  res.json({ data })
})

/** Updates only the calling user's personal default environment for one workspace link. */
slackRouter.patch('/installations/:id/link/defaults', async (req, res) => {
  assertSlackEnabled()
  const { id } = idParamSchema.parse(req.params)
  const { defaultEnvironmentId } = z
    .object({ defaultEnvironmentId: z.string().min(1).max(128).nullable() })
    .parse(req.body)
  const data = await updatePersonalSlackLinkDefaults({
    installationId: id,
    userId: req.user!.id,
    defaultEnvironmentId,
  })
  res.json({ data })
})

/** Reads one installation (admins see full policy/rules; linked members see only metadata + own link). */
slackRouter.get('/installations/:id', async (req, res) => {
  assertSlackEnabled()
  const { id } = idParamSchema.parse(req.params)
  const data = await getSlackInstallationDetail(id, req.user!.id)
  res.json({ data })
})

/** Updates workspace-level Slack policy (admin-only). */
slackRouter.patch('/installations/:id/policy', async (req, res) => {
  assertSlackEnabled()
  const { id } = idParamSchema.parse(req.params)
  const patch = z
    .object({
      dmEnabled: z.boolean().optional(),
      threadContextEnabled: z.boolean().optional(),
      fileImportEnabled: z.boolean().optional(),
      defaultOutputMode: outputModeSchema.optional(),
      restrictToAllowedUsers: z.boolean().optional(),
      allowedSlackUserIds: z.array(slackUserIdSchema).max(500).optional(),
      defaultAgentCredentialId: z.string().min(1).max(128).nullable().optional(),
      defaultModel: z.string().trim().min(1).max(200).nullable().optional(),
      defaultEffort: z.string().trim().min(1).max(64).nullable().optional(),
    })
    .strict()
    .parse(req.body)
  const data = await updateSlackWorkspacePolicy(id, req.user!.id, patch)
  res.json({ data })
})

/** Lists invited non-Slack-Connect channels from Slack (admin-only). */
slackRouter.get('/installations/:id/channels/available', async (req, res) => {
  assertSlackEnabled()
  const { id } = idParamSchema.parse(req.params)
  const data = await listAvailableSlackChannels(id, req.user!.id)
  res.json({ data })
})

/** Creates or updates a channel policy rule validated against Slack (admin-only). */
slackRouter.put('/installations/:id/channels/:channelId', async (req, res) => {
  assertSlackEnabled()
  const { id, channelId } = channelParamSchema.parse(req.params)
  const body = z
    .object({
      enabled: z.boolean().optional(),
      allowSteering: z.boolean().optional(),
      threadContextEnabled: z.boolean().nullable().optional(),
      fileImportEnabled: z.boolean().nullable().optional(),
      outputMode: outputModeSchema.nullable().optional(),
      defaultEnvironmentId: z.string().min(1).max(128).nullable().optional(),
      defaultAgentCredentialId: z.string().min(1).max(128).nullable().optional(),
      defaultModel: z.string().trim().min(1).max(200).nullable().optional(),
      defaultEffort: z.string().trim().min(1).max(64).nullable().optional(),
    })
    .strict()
    .parse(req.body)
  const data = await upsertSlackChannelRule(id, req.user!.id, channelId, body)
  res.json({ data })
})

/** Removes a channel policy rule (admin-only). */
slackRouter.delete('/installations/:id/channels/:channelId', async (req, res) => {
  assertSlackEnabled()
  const { id, channelId } = channelParamSchema.parse(req.params)
  await deleteSlackChannelRule(id, req.user!.id, channelId)
  res.status(204).end()
})

/** Disconnects a Slack workspace installation locally and attempts provider revocation (admin-only). */
slackRouter.post('/installations/:id/disconnect', async (req, res) => {
  assertSlackEnabled()
  const { id } = idParamSchema.parse(req.params)
  const data = await disconnectSlackInstallation({
    installationId: id,
    actorUserId: req.user!.id,
  })
  res.json({ data })
})

/** Alias for disconnecting a Slack workspace installation (admin-only). */
slackRouter.delete('/installations/:id', async (req, res) => {
  assertSlackEnabled()
  const { id } = idParamSchema.parse(req.params)
  const data = await disconnectSlackInstallation({
    installationId: id,
    actorUserId: req.user!.id,
  })
  res.json({ data })
})
