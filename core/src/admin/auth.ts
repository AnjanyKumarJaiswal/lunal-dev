import { createHash, timingSafeEqual } from 'node:crypto'
import type { NextFunction, Request, Response } from 'express'
import { env } from '../config/env.js'

const MAX_FAILED_PER_MINUTE = 10

const sha256 = (value: string) => createHash('sha256').update(value, 'utf8').digest()
const expected = env.ADMIN_API_KEY ? sha256(env.ADMIN_API_KEY) : null

const bearerToken = (req: Request) => {
  const [scheme, token] = (req.headers.authorization ?? '').split(' ')
  return scheme?.toLowerCase() === 'bearer' && token ? token : null
}

// Failed attempts per IP, in memory (one API replica).
const failures = new Map<string, { count: number; resetAt: number }>()

const tooManyFailures = (ip: string) => {
  const now = Date.now()
  const entry = failures.get(ip)
  if (!entry || entry.resetAt < now) {
    failures.set(ip, { count: 1, resetAt: now + 60_000 })
    return false
  }
  entry.count++
  return entry.count > MAX_FAILED_PER_MINUTE
}

/**
 * Guards /admin/v1 with one static key, `Authorization: Bearer <ADMIN_API_KEY>`.
 * Server-to-server only (the admin dashboard's backend). Fails closed when the
 * key is unset; compares digests in constant time; rate limits failures per IP.
 */
export const requireAdminKey = (req: Request, res: Response, next: NextFunction) => {
  if (!expected) {
    res.status(503).json({ error: 'Admin API is not configured' })
    return
  }
  const token = bearerToken(req)
  if (token && timingSafeEqual(sha256(token), expected)) return next()
  if (tooManyFailures(req.ip ?? 'unknown')) {
    res.status(429).json({ error: 'Too many failed attempts' })
    return
  }
  res.status(401).json({ error: 'Unauthorized' })
}

/** Logs each admin request (method, path, status, ip), never the body or key. */
export const auditLog = (req: Request, res: Response, next: NextFunction) => {
  const started = Date.now()
  res.on('finish', () => {
    console.log(
      `[admin] ${req.method} ${req.originalUrl.split('?')[0]} -> ${res.statusCode} (${Date.now() - started}ms) ip=${req.ip}`,
    )
  })
  next()
}
