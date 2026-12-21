import type { NextFunction, Request, Response } from 'express'
import { describe, expect, test } from 'vitest'
import { HttpError } from '../src/lib/http-error.ts'
import { errorHandler } from '../src/middleware/error.ts'

const sentFor = (error: unknown) => {
  const sent: { status?: number; body?: unknown } = {}
  const res = {
    status(code: number) {
      sent.status = code
      return this
    },
    json(body: unknown) {
      sent.body = body
    },
  }
  errorHandler(error, {} as Request, res as unknown as Response, (() => {}) as NextFunction)
  return sent
}

describe('errorHandler', () => {
  test.each([502, 504])('a %i goes out as 503, its message intact (Cloudflare replaces the body of a 502 or 504)', (status) => {
    expect(sentFor(new HttpError(status, 'desktop_failed', 'This sandbox runs Alpine.'))).toEqual({
      status: 503,
      body: { error: { code: 'desktop_failed', message: 'This sandbox runs Alpine.' } },
    })
  })

  test.each([400, 404, 409, 422, 503])('a %i keeps its status', (status) => {
    expect(sentFor(new HttpError(status, 'code', 'Message.')).status).toBe(status)
  })
})
