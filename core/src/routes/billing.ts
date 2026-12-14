import { Router } from 'express'
import { requireAuth } from '../middleware/auth.js'
import { billingStatus, createCheckout, createPortal } from '../services/billing-service.js'

export const billingRouter = Router()
billingRouter.use(requireAuth)

/** The user's plan: whether they hold the Self-host license, and its price. */
billingRouter.get('/', async (req, res) => {
  res.json({ data: await billingStatus(req.user!.id) })
})

/** Starts a Polar checkout for the license. */
billingRouter.post('/checkout', async (req, res) => {
  res.json({ data: { url: await createCheckout(req.user!) } })
})

/** Polar's customer portal: receipts and invoices. */
billingRouter.post('/portal', async (req, res) => {
  res.json({ data: { url: await createPortal(req.user!) } })
})
