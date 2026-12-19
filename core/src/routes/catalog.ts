import { Router } from 'express'
import { refreshAcpRegistry } from '../agents/acp-registry.js'
import { refreshModelList } from '../agents/model-list.js'
import { listAgents } from '../agents/registry.js'
import { requireAuth } from '../middleware/auth.js'
import { listProviders } from '../sandbox/registry.js'

/** What users can connect, and the fields each one's connect form needs. */
// Mounted at /api, so auth is per-route (a router-wide use() would run for every /api request).
export const catalogRouter = Router()

catalogRouter.get('/providers', requireAuth, (_req, res) => {
  res.json({ data: listProviders() })
})

catalogRouter.get('/agents', requireAuth, (_req, res) => {
  // Answers at once with what the server has; the ACP registry (the options of one of its fields)
  // refreshes in the background and shows from the next request.
  void refreshAcpRegistry()
  void refreshModelList()
  res.json({ data: listAgents() })
})
