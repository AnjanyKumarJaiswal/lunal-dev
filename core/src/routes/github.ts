import { Router } from 'express'
import { z } from 'zod'
import { requireAuth } from '../middleware/auth.js'
import {
  completeGitHubConnection,
  disconnectGitHub,
  getGitHubStatus,
  listBranches,
  listRepos,
} from '../services/github-service.js'

export const githubRouter = Router()
githubRouter.use(requireAuth)

/** Connection state, installations, and fresh connect/install URLs (each with a signed state). */
githubRouter.get('/', async (req, res) => {
  res.json({ data: await getGitHubStatus(req.user!.id) })
})

/**
 * Called by the web app's /github/callback page with what GitHub redirected
 * back with (after OAuth, or after installing the app).
 */
githubRouter.post('/callback', async (req, res) => {
  const { code, state } = z
    .object({ code: z.string().min(1).max(512), state: z.string().min(1).max(1024) })
    .parse(req.body)
  await completeGitHubConnection(req.user!.id, code, state)
  res.json({ data: await getGitHubStatus(req.user!.id) })
})

githubRouter.delete('/', async (req, res) => {
  await disconnectGitHub(req.user!.id)
  res.status(204).end()
})

githubRouter.get('/repos', async (req, res) => {
  res.json({ data: await listRepos(req.user!.id) })
})

/** A repo's branches, its default first: ?repo=owner/name. */
githubRouter.get('/branches', async (req, res) => {
  const { repo } = z.object({ repo: z.string().min(3).max(141) }).parse(req.query)
  res.json({ data: await listBranches(req.user!.id, repo) })
})
