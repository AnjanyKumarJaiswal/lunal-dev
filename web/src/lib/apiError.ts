interface ApiErrorBody {
  error?: { code?: string; message?: string; issues?: Array<{ message?: string }> }
}

const body = (error: unknown): ApiErrorBody | undefined =>
  typeof error === 'object' && error !== null && 'response' in error
    ? ((error as { response?: { data?: ApiErrorBody } }).response?.data ?? undefined)
    : undefined

/** The backend's `{ error: { code, message } }` envelope, with a fallback. */
export const apiErrorMessage = (error: unknown, fallback = 'Something went wrong.') => {
  const payload = body(error)?.error
  return payload?.issues?.[0]?.message || payload?.message || fallback
}

export const apiErrorCode = (error: unknown) => body(error)?.error?.code
