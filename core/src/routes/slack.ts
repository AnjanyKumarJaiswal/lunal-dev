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

export const slackRouter = Router()
slackRouter.use(requireAuth)

const optionalScopeSchema = z.enum(SLACK_OPTIONAL_BOT_SCOPES)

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
