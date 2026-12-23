import { getClerkInstance } from '@clerk/expo'
import { apiUrl } from '@/lib/config'

/** A non-2xx answer from core: its status, and its `{ error: { code, message } }`. */
export class ApiError extends Error {
  constructor(
    readonly status: number,
    readonly code: string | undefined,
    message: string,
  ) {
    super(message)
  }
}

export const isAuthRejection = (error: unknown) => error instanceof ApiError && (error.status === 401 || error.status === 403)

export const apiErrorMessage = (error: unknown, fallback = 'Something went wrong.') =>
  error instanceof Error && error.message ? error.message : fallback

export const apiErrorCode = (error: unknown) => (error instanceof ApiError ? error.code : undefined)

type Params = Record<string, string | number | boolean | null | undefined>
interface Options {
  /** Query parameters; undefined and null ones are left out. */
  params?: Params
  timeout?: number
  /** Ends the request early (a query that's no longer wanted). */
  signal?: AbortSignal
  token?: string | null
}

/** A fresh Clerk session token (short-lived, refreshed by Clerk). */
export const getToken = async () => (await getClerkInstance().session?.getToken()) ?? null

const query = (params: Params | undefined) => {
  if (!params) return ''
  const pairs = Object.entries(params).flatMap(([key, value]) =>
    value === undefined || value === null ? [] : [`${encodeURIComponent(key)}=${encodeURIComponent(String(value))}`],
  )
  return pairs.length ? `?${pairs.join('&')}` : ''
}

/** Calls core and gives what's in its `{ data }` envelope. */
async function request<T>(
  method: string,
  path: string,
  body: unknown,
  { params, timeout = 12_000, signal, token }: Options = {},
): Promise<T> {
  const bearer = token !== undefined ? token : await getToken()
  const controller = new AbortController()
  const timer = setTimeout(() => controller.abort(), timeout)
  const cancel = () => controller.abort()
  if (signal?.aborted) cancel()
  signal?.addEventListener('abort', cancel)
  try {
    const res = await fetch(`${apiUrl}${path}${query(params)}`, {
      method,
      headers: {
        ...(body === undefined ? {} : { 'Content-Type': 'application/json' }),
        ...(bearer ? { Authorization: `Bearer ${bearer}` } : {}),
      },
      body: body === undefined ? undefined : JSON.stringify(body),
      signal: controller.signal,
    })
    const json = await res.json().catch(() => null)
    if (!res.ok) {
      const error = json?.error as { code?: string; message?: string; issues?: { message?: string }[] } | undefined
      throw new ApiError(res.status, error?.code, error?.issues?.[0]?.message || error?.message || `Request failed (${res.status}).`)
    }
    return json as T
  } catch (error) {
    if (error instanceof ApiError) throw error
    if (controller.signal.aborted && !signal?.aborted) throw new ApiError(0, 'timeout', 'The server took too long to answer. Try again.')
    throw new ApiError(0, 'network', "Couldn't reach the server. Check your connection.")
  } finally {
    clearTimeout(timer)
    signal?.removeEventListener('abort', cancel)
  }
}

const unwrap = async <T>(answer: Promise<{ data: T }>) => (await answer)?.data as T

/** Core's API. Each call gives the `data` in core's answer, or throws an ApiError. */
export const api = {
  get: <T>(path: string, options?: Options) => unwrap(request<{ data: T }>('GET', path, undefined, options)),
  post: <T>(path: string, body?: unknown, options?: Options) => unwrap(request<{ data: T }>('POST', path, body, options)),
  put: <T>(path: string, body?: unknown, options?: Options) => unwrap(request<{ data: T }>('PUT', path, body, options)),
  patch: <T>(path: string, body?: unknown, options?: Options) => unwrap(request<{ data: T }>('PATCH', path, body, options)),
  delete: <T = void>(path: string, options?: Options) => unwrap(request<{ data: T }>('DELETE', path, undefined, options)),
  /** The whole answer, for the few that carry more than `data`. */
  raw: <T>(method: string, path: string, body?: unknown, options?: Options) => request<T>(method, path, body, options),
}
