import express, { Router } from 'express'
import rateLimit from 'express-rate-limit'
import { z } from 'zod'
import { requireAuth } from '../middleware/auth.js'
import { checkSchoolEmail, MAX_DOCUMENT_BYTES, studentStatus, submitDocument, verifySchoolEmail } from '../services/student-service.js'
import { prisma } from '../lib/prisma.js'

/** The Self-host plan free for students: see student-service.ts. */
export const studentRouter = Router()
studentRouter.use(requireAuth)

/** Per person, not per address: a whole campus can share one. */
const limit = (perHour: number) =>
  rateLimit({
    windowMs: 60 * 60_000,
    limit: perHour,
    standardHeaders: 'draft-8',
    legacyHeaders: false,
    keyGenerator: (req) => req.user!.id,
    message: { error: { code: 'rate_limited', message: 'Too many tries. Try again in an hour.' } },
  })

const emailBody = z.object({ email: z.email().max(254) })
const freshStatus = async (id: string) => studentStatus(await prisma.user.findUniqueOrThrow({ where: { id } }))

studentRouter.get('/', async (req, res) => {
  res.json({ data: await studentStatus(req.user!) })
})

/** Before a code is sent: is it a school's address, and unused? */
studentRouter.post('/email/check', limit(30), async (req, res) => {
  res.json({ data: await checkSchoolEmail(req.user!, emailBody.parse(req.body).email) })
})

/** After Clerk verified the address. */
studentRouter.post('/email', limit(30), async (req, res) => {
  await verifySchoolEmail(req.user!, emailBody.parse(req.body).email)
  res.json({ data: await freshStatus(req.user!.id) })
})

/** The file is the body; the school's name is ?school=. */
studentRouter.post('/document', limit(10), express.raw({ type: () => true, limit: MAX_DOCUMENT_BYTES }), async (req, res) => {
  const { school } = z.object({ school: z.string().trim().min(2).max(200) }).parse(req.query)
  await submitDocument(req.user!, school, Buffer.isBuffer(req.body) ? new Uint8Array(req.body) : new Uint8Array())
  res.status(201).json({ data: await freshStatus(req.user!.id) })
})
