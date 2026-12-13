export class HttpError extends Error {
  constructor(
    readonly status: number,
    readonly code: string,
    message: string,
  ) {
    super(message)
  }
}

export const unauthorized = (message = 'Authentication required.') =>
  new HttpError(401, 'unauthorized', message)

export const forbidden = (code: string, message: string) =>
  new HttpError(403, code, message)

export const badRequest = (code: string, message: string) => new HttpError(400, code, message)

export const notFoundError = (message = 'Not found.') => new HttpError(404, 'not_found', message)

export const conflict = (code: string, message: string) => new HttpError(409, code, message)
