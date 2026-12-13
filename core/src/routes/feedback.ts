import { Router } from 'express'
import rateLimit from 'express-rate-limit'
import { z } from 'zod'
import { prisma } from '../lib/prisma.js'
import { requireAuth } from '../middleware/auth.js'

/** Feedback and bug reports from the sidebar's Feedback menu. */
export const feedbackRouter = Router()
feedbackRouter.use(requireAuth)

feedbackRouter.post(
  '/',
  rateLimit({ windowMs: 60 * 60_000, limit: 20, standardHeaders: 'draft-8', legacyHeaders: false }),
  async (req, res) => {
    const body = z
      .object({
        kind: z.enum(['FEEDBACK', 'BUG']),
        message: z.string().trim().min(1).max(5_000),
        page: z.string().max(500).optional(),
      })
      .parse(req.body)
    const feedback = await prisma.feedback.create({
      data: {
        userId: req.user!.id,
        kind: body.kind,
        message: body.message,
        page: body.page,
        userAgent: req.get('user-agent')?.slice(0, 500),
      },
      select: { id: true },
    })
    res.status(201).json({ data: feedback })
  },
)
