import { verifyWebhook } from '@clerk/express/webhooks'
import express, { Router } from 'express'
import { env } from '../config/env.js'
import { prisma } from '../lib/prisma.js'
import { deleteUserByClerkId, syncUserFromClerk } from '../services/user-service.js'

export const webhooksRouter = Router()

// Signature verification needs the exact raw bytes, so this router parses its
// own body and must be mounted before express.json().
webhooksRouter.post('/clerk', express.raw({ type: 'application/json', limit: '512kb' }), async (req, res) => {
  if (!env.CLERK_WEBHOOK_SIGNING_SECRET) {
    res.status(503).json({ error: { code: 'webhooks_disabled', message: 'Webhooks are not configured.' } })
    return
  }

  let event
  try {
    event = await verifyWebhook(req, { signingSecret: env.CLERK_WEBHOOK_SIGNING_SECRET })
  } catch {
    res.status(400).json({ error: { code: 'invalid_signature', message: 'Webhook verification failed.' } })
    return
  }

  const deliveryId = req.header('svix-id')!
  const alreadyProcessed = await prisma.webhookEvent.findUnique({ where: { id: deliveryId } })
  if (alreadyProcessed) {
    res.json({ received: true, duplicate: true })
    return
  }

  switch (event.type) {
    case 'user.created':
    case 'user.updated':
      // Treat the event as a signal and re-read the user from Clerk, so a
      // late or replayed delivery can never write stale data.
      await syncUserFromClerk(event.data.id)
      break
    case 'user.deleted':
      if (event.data.id) await deleteUserByClerkId(event.data.id)
      break
  }

  // Recorded only after a successful sync; a failure returns 500 and Svix retries.
  await prisma.webhookEvent.create({ data: { id: deliveryId, type: event.type } }).catch(() => {})
  res.json({ received: true })
})
