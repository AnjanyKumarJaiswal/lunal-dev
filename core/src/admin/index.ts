import express, { Router, type NextFunction, type Request, type Response } from 'express'
import type { Prisma } from '../generated/prisma/client.js'
import { HttpError } from '../lib/http-error.js'
import { prisma } from '../lib/prisma.js'
import { pricing, setPrices } from '../services/billing-service.js'
import { auditLog, requireAdminKey } from './auth.js'

/**
 * Admin API, mounted at /admin/v1 and consumed only by the admin dashboard's
 * server. Accounts, usage counts, agent runs (status, timing and Lunal's own
 * error line), sandboxes, onboarding answers, the feedback and bug reports
 * people send from the app, and the Self-host plan's prices. Nothing else
 * users store: no credentials, task titles, prompts, messages or output.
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
const perDay = async (table: 'User' | 'Task' | 'TaskMessage', days: number) => {
  const since = new Date(Date.now() - days * DAY)
  // Messages: only the agent's replies (one per run).
  const only = table === 'TaskMessage' ? `AND "role" = 'AGENT'` : ''
  const rows = await prisma.$queryRawUnsafe<Array<{ d: string; n: bigint }>>(
    `SELECT to_char(date_trunc('day', "createdAt" AT TIME ZONE 'UTC'), 'YYYY-MM-DD') AS d, count(*) AS n
     FROM "${table}" WHERE "createdAt" >= $1 ${only} GROUP BY 1 ORDER BY 1`,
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
    licensed,
    onboarded,
    runsByDay,
    runs7d,
    runsFailed7d,
    runTime7d,
    activeUsers7d,
    keysByProvider,
    liveByProvider,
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
    prisma.user.count({ where: { selfHostLicensedAt: { not: null } } }),
    prisma.user.count({ where: { onboardedAt: { not: null } } }),
    perDay('TaskMessage', 30),
    prisma.taskMessage.count({ where: { role: 'AGENT', ...since(7) } }),
    prisma.taskMessage.count({ where: { role: 'AGENT', status: 'FAILED', ...since(7) } }),
    prisma.taskMessage.aggregate({ where: { role: 'AGENT', status: 'DONE', durationMs: { not: null }, ...since(7) }, _avg: { durationMs: true } }),
    prisma.$queryRaw<Array<{ n: bigint }>>`
      SELECT count(DISTINCT t."userId") AS n FROM "TaskMessage" m JOIN "Task" t ON t.id = m."taskId"
      WHERE m."role" = 'USER' AND m."createdAt" >= ${new Date(now - 7 * DAY)}`,
    prisma.providerCredential.groupBy({ by: ['kind', 'provider'], _count: { _all: true } }),
    prisma.sandbox.groupBy({ by: ['provider'], where: { status: { in: ['STARTING', 'RUNNING'] } }, _count: { _all: true } }),
  ])
  const keys = (kind: 'SANDBOX' | 'AGENT') =>
    keysByProvider
      .filter((row) => row.kind === kind)
      .map((row) => ({ provider: row.provider, count: row._count._all }))
      .sort((a, b) => b.count - a.count)
  res.json({
    totals: {
      users,
      blockedUsers,
      tasks,
      tasksRunning,
      sandboxesLive,
      credentials,
      github,
      feedbackNew,
      licensed,
      onboarded,
    },
    growth: {
      usersToday,
      users7d,
      tasks7d,
      runs7d,
      runsFailed7d,
      activeUsers7d: Number(activeUsers7d[0]?.n ?? 0),
      avgRunMs7d: Math.round(runTime7d._avg.durationMs ?? 0),
    },
    byDay: { users: usersByDay, tasks: tasksByDay, runs: runsByDay },
    providers: {
      sandboxKeys: keys('SANDBOX'),
      agentKeys: keys('AGENT'),
      liveSandboxes: liveByProvider.map((row) => ({ provider: row.provider, count: row._count._all })).sort((a, b) => b.count - a.count),
    },
  })
})

/** ?q=&filter=all|blocked|admin|licensed|unverified&limit=&cursor= : newest first. */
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
    ...(filter === 'blocked'
      ? { blocked: true }
      : filter === 'admin'
        ? { role: 'ADMIN' }
        : filter === 'licensed'
          ? { selfHostLicensedAt: { not: null } }
          : filter === 'unverified'
            ? { emailVerified: false }
            : {}),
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
        onboardedAt: true,
        heardFrom: true,
        selfHostLicensedAt: true,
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

// --- Agent runs ---

/** The first line of a failed run's error: Lunal's own words, not the script output that may follow. */
const errorLine = (error: string | null) => (error ? error.split('\n')[0]!.slice(0, 300) : null)

/** ?status=all|failed|running|done&q=(user email)&limit=&cursor= : newest first. */
adminRoutes.get('/runs', async (req, res) => {
  const status = str(req.query.status)
  const q = str(req.query.q)
  const cursor = str(req.query.cursor)
  const limit = limitOf(req.query.limit)
  const where: Prisma.TaskMessageWhereInput = {
    role: 'AGENT',
    ...(status === 'failed' ? { status: 'FAILED' } : status === 'running' ? { status: { in: ['RUNNING', 'QUEUED'] } } : status === 'done' ? { status: 'DONE' } : {}),
    ...(q ? { task: { user: { email: { contains: q, mode: 'insensitive' } } } } : {}),
  }
  const [rows, total] = await Promise.all([
    prisma.taskMessage.findMany({
      where,
      orderBy: [{ createdAt: 'desc' }, { id: 'desc' }],
      take: limit + 1,
      ...(cursor ? { cursor: { id: cursor }, skip: 1 } : {}),
      select: {
        id: true,
        status: true,
        phase: true,
        error: true,
        durationMs: true,
        createdAt: true,
        taskId: true,
        chat: { select: { number: true, model: true, agentCredentialId: true } },
        task: {
          select: {
            model: true,
            agentCredentialId: true,
            sandboxCredentialId: true,
            user: { select: { id: true, email: true, firstName: true, lastName: true, imageUrl: true } },
          },
        },
      },
    }),
    prisma.taskMessage.count({ where }),
  ])
  const page = rows.slice(0, limit)
  // Which agent and sandbox provider each ran on (the keys' providers, never the keys).
  const ids = [...new Set(page.flatMap((row) => [row.chat.agentCredentialId ?? row.task.agentCredentialId, row.task.sandboxCredentialId]))]
  const providers = new Map(
    (await prisma.providerCredential.findMany({ where: { id: { in: ids } }, select: { id: true, provider: true } })).map((c) => [c.id, c.provider]),
  )
  res.json({
    runs: page.map((row) => ({
      id: row.id,
      taskId: row.taskId,
      chat: row.chat.number,
      status: row.status,
      phase: row.status === 'RUNNING' ? row.phase : null,
      error: errorLine(row.error),
      durationMs: row.durationMs,
      createdAt: row.createdAt,
      agent: providers.get(row.chat.agentCredentialId ?? row.task.agentCredentialId) ?? null,
      model: row.chat.agentCredentialId ? row.chat.model : (row.chat.model ?? row.task.model),
      sandbox: providers.get(row.task.sandboxCredentialId) ?? null,
      user: row.task.user,
    })),
    total,
    nextCursor: rows.length > limit ? page[page.length - 1]!.id : null,
  })
})

// --- Sandboxes ---

const LIVE = ['STARTING', 'RUNNING', 'STOPPED'] as const

/** ?status=live|running|stopped|error|all&provider=&limit=&cursor= : newest first. */
adminRoutes.get('/sandboxes', async (req, res) => {
  const status = str(req.query.status) || 'live'
  const provider = str(req.query.provider)
  const cursor = str(req.query.cursor)
  const limit = limitOf(req.query.limit)
  const where: Prisma.SandboxWhereInput = {
    ...(status === 'live'
      ? { status: { in: [...LIVE] } }
      : status === 'running'
        ? { status: { in: ['STARTING', 'RUNNING'] } }
        : status === 'stopped'
          ? { status: 'STOPPED' }
          : status === 'error'
            ? { status: 'ERROR' }
            : {}),
    ...(provider ? { provider } : {}),
  }
  const [rows, total, byProvider] = await Promise.all([
    prisma.sandbox.findMany({
      where,
      orderBy: [{ createdAt: 'desc' }, { id: 'desc' }],
      take: limit + 1,
      ...(cursor ? { cursor: { id: cursor }, skip: 1 } : {}),
      select: {
        id: true,
        provider: true,
        status: true,
        template: true,
        pauseWhenIdle: true,
        lastActiveAt: true,
        expiresAt: true,
        lastError: true,
        createdAt: true,
        terminatedAt: true,
        user: { select: { id: true, email: true, firstName: true, lastName: true, imageUrl: true } },
        _count: { select: { tasks: true } },
      },
    }),
    prisma.sandbox.count({ where }),
    prisma.sandbox.groupBy({ by: ['provider'], where: { status: { in: [...LIVE] } }, _count: { _all: true } }),
  ])
  const page = rows.slice(0, limit)
  res.json({
    sandboxes: page.map(({ _count, lastError, ...row }) => ({ ...row, lastError: errorLine(lastError), tasks: _count.tasks })),
    total,
    providers: byProvider.map((row) => ({ provider: row.provider, count: row._count._all })).sort((a, b) => b.count - a.count),
    nextCursor: rows.length > limit ? page[page.length - 1]!.id : null,
  })
})

// --- Onboarding ---

/** Answers to "Where did you hear about Lunal?": { total, counts, sources }, most first. */
adminRoutes.get('/onboarding/source-stats', async (_req, res) => {
  const rows = await prisma.user.groupBy({ by: ['heardFrom'], where: { heardFrom: { not: null } }, _count: { _all: true } })
  const counts = Object.fromEntries(rows.map((row) => [row.heardFrom!, row._count._all]))
  const sources = Object.keys(counts).sort((a, b) => counts[b]! - counts[a]!)
  res.json({ total: rows.reduce((n, row) => n + row._count._all, 0), counts, sources })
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
