import type { NextFunction, Request, Response } from 'express'
import { ZodError } from 'zod'
import { isProduction } from '../config/env.js'
import { errorReason } from '../lib/error-reason.js'
import { HttpError } from '../lib/http-error.js'

export const notFound = (_req: Request, res: Response) => {
  res.status(404).json({ error: { code: 'not_found', message: 'Route not found.' } })
}

// Never leaks stack traces, nor internal messages in production.
export const errorHandler = (err: unknown, _req: Request, res: Response, _next: NextFunction) => {
  if (err instanceof HttpError) {
    res.status(err.status).json({ error: { code: err.code, message: err.message } })
    return
  }

  if (err instanceof ZodError) {
    res.status(400).json({
      error: { code: 'validation_error', message: 'Invalid request.', issues: err.issues },
    })
    return
  }

  // Malformed JSON bodies from express.json().
  if (typeof err === 'object' && err !== null && 'type' in err && err.type === 'entity.parse.failed') {
    res.status(400).json({ error: { code: 'invalid_json', message: 'Malformed JSON body.' } })
    return
  }

  console.error(err)
  const message = isProduction ? 'Something went wrong.' : `Something went wrong: ${errorReason(err)}`
  res.status(500).json({ error: { code: 'internal_error', message } })
}
