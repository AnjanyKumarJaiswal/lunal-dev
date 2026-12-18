import { Router } from 'express'
import { z } from 'zod'
import { requireAuth } from '../middleware/auth.js'
import {
  createCredential,
  credentialSizes,
  deleteCredential,
  getCredential,
  revealCredentials,
  listCredentials,
  refreshMissingModels,
  refreshStaleLimits,
  reverifyCredential,
  setCustomModel,
  toCredentialDto,
  updateCredential,
} from '../services/credential-service.js'
import { destroySandbox } from '../services/sandbox-service.js'

/** The user's saved keys for sandbox providers (`kind: SANDBOX`) and agents (`kind: AGENT`). */
export const credentialsRouter = Router()
credentialsRouter.use(requireAuth)

const idParam = z.object({ id: z.string().min(1).max(64) })
const kind = z.enum(['SANDBOX', 'AGENT'])
const label = z.string().trim().min(1).max(60)
const fields = z.record(z.string(), z.unknown())

credentialsRouter.get('/', async (req, res) => {
  const query = z.object({ kind: kind.optional() }).parse(req.query)
  const credentials = await listCredentials(req.user!.id, query.kind)
  // Usage older than a few minutes is read again in the background; the next listing has it.
  refreshStaleLimits(credentials)
  // So are the models of agent keys that have none listed yet.
  refreshMissingModels(credentials)
  res.json({ data: credentials.map(toCredentialDto) })
})

credentialsRouter.post('/', async (req, res) => {
  const body = z
    .object({ kind: kind.default('SANDBOX'), provider: z.string().min(1).max(40), label: label.optional(), fields })
    .parse(req.body)
  const credential = await createCredential(req.user!.id, body)
  res.status(201).json({ data: toCredentialDto(credential) })
})

credentialsRouter.patch('/:id', async (req, res) => {
  const { id } = idParam.parse(req.params)
  const body = z
    .object({ label: label.optional(), fields: fields.optional() })
    .refine((value) => value.label !== undefined || value.fields !== undefined, 'Nothing to update.')
    .parse(req.body)
  const credential = await updateCredential(req.user!.id, id, body)
  res.json({ data: toCredentialDto(credential) })
})

const customModel = z.object({ id: z.string().trim().min(1).max(200), label: z.string().trim().max(80).optional() })

/** Adds a model by hand to an agent key ("Other model…"). */
credentialsRouter.post('/:id/models', async (req, res) => {
  const { id } = idParam.parse(req.params)
  const credential = await setCustomModel(req.user!.id, id, customModel.parse(req.body))
  res.json({ data: toCredentialDto(credential) })
})

/** Takes away a model added by hand. */
credentialsRouter.delete('/:id/models', async (req, res) => {
  const { id } = idParam.parse(req.params)
  const credential = await setCustomModel(req.user!.id, id, customModel.pick({ id: true }).parse(req.query), true)
  res.json({ data: toCredentialDto(credential) })
})

credentialsRouter.post('/:id/verify', async (req, res) => {
  const { id } = idParam.parse(req.params)
  const credential = await reverifyCredential(req.user!.id, id)
  res.json({ data: toCredentialDto(credential) })
})

/** Machine sizes a sandbox credential can start, with prices; sizes beyond the account's limits are locked. */
/** The key's saved fields (API key, token…), for its owner to see. Never cached. */
credentialsRouter.get('/:id/reveal', async (req, res) => {
  const { id } = idParam.parse(req.params)
  res.set('Cache-Control', 'no-store')
  res.json({ data: revealCredentials(await getCredential(req.user!.id, id)) })
})

credentialsRouter.get('/:id/sizes', async (req, res) => {
  const { id } = idParam.parse(req.params)
  res.json({ data: await credentialSizes(req.user!.id, id) })
})

credentialsRouter.delete('/:id', async (req, res) => {
  const { id } = idParam.parse(req.params)
  const { destroySandboxes } = z
    .object({ destroySandboxes: z.enum(['true', 'false']).default('false') })
    .parse(req.query)
  await deleteCredential(req.user!.id, id, destroySandbox, { destroySandboxes: destroySandboxes === 'true' })
  res.status(204).end()
})
