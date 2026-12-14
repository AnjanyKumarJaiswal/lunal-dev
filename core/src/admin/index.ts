import express, { Router, type NextFunction, type Request, type Response } from 'express'
import type { Prisma } from '../generated/prisma/client.js'
import { HttpError } from '../lib/http-error.js'
import { prisma } from '../lib/prisma.js'
import { pricing, setPrices } from '../services/billing-service.js'
import { auditLog, requireAdminKey } from './auth.js'

/**
 * Admin API, mounted at /admin/v1 and consumed only by the admin dashboard's
 * server. Accounts, usage counts, and the feedback and bug reports people
 * send from the app, and the Self-host plan's prices. Nothing else users store: no credentials, task prompts
 * or messages.
 */
export const adminRoutes = Router()

adminRoutes.use(auditLog, requireAdminKey, express.json({ limit: '10kb' }), (_req, res, next) => {
  res.set('Cache-Control', 'no-store')
  next()
})

const DAY = 24 * 60 * 60_000
const str = (value: unknown) => (typeof value === 'string' ? value.trim() : '')
const limitOf = (value: unknown, fallback = 30) => {
  const n = Number(value)
  return Number.isInteger(n) && n > 0 ? Math.min(n, 200) : fallback
}

/** Rows per UTC day for the last `days` days, as { _id: 'YYYY-MM-DD', count }. */
const perDay = async (table: 'User' | 'Task', days: number) => {
  const since = new Date(Date.now() - days * DAY)
  const rows = await prisma.$queryRawUnsafe<Array<{ d: string; n: bigint }>>(
    `SELECT to_char(date_trunc('day', "createdAt" AT TIME ZONE 'UTC'), 'YYYY-MM-DD') AS d, count(*) AS n
     FROM "${table}" WHERE "createdAt" >= $1 GROUP BY 1 ORDER BY 1`,
    since,
  )
  return rows.map((r) => ({ _id: r.d, count: Number(r.n) }))
}

adminRoutes.get('/stats/overview', async (_req, res) => {
  const now = Date.now()
  const since = (days: number) => ({ createdAt: { gte: new Date(now - days * DAY) } })
  const [
    users,
    usersToday,
    users7d,
    blockedUsers,
    tasks,
    tasksRunning,
    tasks7d,
    sandboxesLive,
    credentials,
    github,
    usersByDay,
    tasksByDay,
    feedbackNew,
  ] = await Promise.all([
    prisma.user.count(),
    prisma.user.count({ where: since(1) }),
    prisma.user.count({ where: since(7) }),
    prisma.user.count({ where: { blocked: true } }),
    prisma.task.count(),
    prisma.task.count({ where: { status: 'RUNNING' } }),
    prisma.task.count({ where: since(7) }),
    prisma.sandbox.count({ where: { status: { in: ['STARTING', 'RUNNING'] } } }),
    prisma.providerCredential.count(),
    prisma.gitHubConnection.count(),
    perDay('User', 30),
    perDay('Task', 30),
    prisma.feedback.count({ where: { reviewed: false } }),
  ])
  res.json({
    totals: { users, blockedUsers, tasks, tasksRunning, sandboxesLive, credentials, github, feedbackNew },
    growth: { usersToday, users7d, tasks7d },
    byDay: { users: usersByDay, tasks: tasksByDay },
  })
})

/** ?q=&filter=all|blocked|admin&limit=&cursor= : newest first. */
adminRoutes.get('/users', async (req, res) => {
  const q = str(req.query.q)
  const filter = str(req.query.filter)
  const cursor = str(req.query.cursor)
  const limit = limitOf(req.query.limit)
  const where: Prisma.UserWhereInput = {
    ...(q
      ? {
          OR: [
            { email: { contains: q, mode: 'insensitive' } },
            { firstName: { contains: q, mode: 'insensitive' } },
            { lastName: { contains: q, mode: 'insensitive' } },
          ],
        }
      : {}),
    ...(filter === 'blocked' ? { blocked: true } : filter === 'admin' ? { role: 'ADMIN' } : {}),
  }
  const [rows, total] = await Promise.all([
    prisma.user.findMany({
      where,
      orderBy: [{ createdAt: 'desc' }, { id: 'desc' }],
      take: limit + 1,
      ...(cursor ? { cursor: { id: cursor }, skip: 1 } : {}),
      select: {
        id: true,
        email: true,
        emailVerified: true,
        firstName: true,
        lastName: true,
        imageUrl: true,
        role: true,
        blocked: true,
        createdAt: true,
        github: { select: { login: true } },
        _count: { select: { tasks: true, credentials: true, sandboxes: true } },
      },
    }),
    prisma.user.count({ where }),
  ])
  const page = rows.slice(0, limit)
  res.json({
    users: page.map(({ github, _count, ...u }) => ({
      ...u,
      githubLogin: github?.login ?? null,
      tasks: _count.tasks,
      credentials: _count.credentials,
      sandboxes: _count.sandboxes,
    })),
    total,
    nextCursor: rows.length > limit ? page[page.length - 1]!.id : null,
  })
})

/** ?q=&status=new|reviewed|all&type=feedback|bug&limit=&cursor= : newest first. */
adminRoutes.get('/feedback', async (req, res) => {
  const q = str(req.query.q)
  const status = str(req.query.status)
  const type = str(req.query.type)
  const cursor = str(req.query.cursor)
  const limit = limitOf(req.query.limit)
  const where: Prisma.FeedbackWhereInput = {
    ...(status === 'new' ? { reviewed: false } : status === 'reviewed' ? { reviewed: true } : {}),
    ...(type === 'bug' ? { kind: 'BUG' } : type === 'feedback' ? { kind: 'FEEDBACK' } : {}),
    ...(q
      ? {
          OR: [
            { message: { contains: q, mode: 'insensitive' } },
            { user: { email: { contains: q, mode: 'insensitive' } } },
          ],
        }
      : {}),
  }
  const [rows, total] = await Promise.all([
    prisma.feedback.findMany({
      where,
      orderBy: [{ createdAt: 'desc' }, { id: 'desc' }],
      take: limit + 1,
      ...(cursor ? { cursor: { id: cursor }, skip: 1 } : {}),
      select: {
        id: true,
        kind: true,
        message: true,
        page: true,
        userAgent: true,
        reviewed: true,
        createdAt: true,
        user: { select: { id: true, email: true, firstName: true, lastName: true, imageUrl: true } },
      },
    }),
    prisma.feedback.count({ where }),
  ])
  const page = rows.slice(0, limit)
  res.json({ feedback: page, total, nextCursor: rows.length > limit ? page[page.length - 1]!.id : null })
})

/** { reviewed: boolean } */
adminRoutes.patch('/feedback/:id', async (req, res) => {
  const reviewed = (req.body as { reviewed?: unknown } | undefined)?.reviewed
  if (typeof reviewed !== 'boolean') return void res.status(400).json({ error: 'reviewed must be a boolean' })
  const { count } = await prisma.feedback.updateMany({ where: { id: String(req.params.id) }, data: { reviewed } })
  if (!count) return void res.status(404).json({ error: 'Not found' })
  res.json({ ok: true })
})

adminRoutes.delete('/feedback/:id', async (req, res) => {
  const { count } = await prisma.feedback.deleteMany({ where: { id: String(req.params.id) } })
  if (!count) return void res.status(404).json({ error: 'Not found' })
  res.json({ ok: true })
})

// --- Pricing: the Self-host plan ---

const cents = (value: unknown) => (Number.isInteger(value) && (value as number) >= 0 && (value as number) <= 1_000_000 ? (value as number) : null)

/** { pricing: { enabled, currency, licenseCents, originalCents } }: the charged price (Polar's) and the crossed-out one. */
adminRoutes.get('/pricing', async (_req, res) => {
  res.json({ pricing: await pricing() })
})

/** { licenseCents, originalCents }: originalCents 0 for no crossed-out price. */
adminRoutes.put('/pricing', async (req, res) => {
  const body = (req.body ?? {}) as { licenseCents?: unknown; originalCents?: unknown }
  const licenseCents = cents(body.licenseCents)
  const originalCents = cents(body.originalCents)
  if (licenseCents === null || licenseCents < 100) return void res.status(400).json({ error: 'The price must be at least $1.00' })
  if (originalCents === null) return void res.status(400).json({ error: 'originalCents must be a whole number of cents' })
  if (originalCents && originalCents <= licenseCents) {
    return void res.status(400).json({ error: 'The original price must be higher than the current price (or 0 for none)' })
  }
  try {
    res.json({ pricing: await setPrices({ licenseCents, originalCents }) })
  } catch (error) {
    if (error instanceof HttpError) return void res.status(error.status).json({ error: error.message })
    throw error
  }
})

adminRoutes.use((_req, res) => {
  res.status(404).json({ error: 'Not found' })
})

adminRoutes.use((err: unknown, _req: Request, res: Response, _next: NextFunction) => {
  console.error('[admin] error:', err)
  res.status(500).json({ error: 'Server error' })
})
