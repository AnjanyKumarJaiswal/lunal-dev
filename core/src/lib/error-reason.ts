const MAX_REASON = 300

const clip = (text: string) => (text.length > MAX_REASON ? `${text.slice(0, MAX_REASON)}…` : text)

/** One error's own text: gRPC's `details` (without the method path), else its message. */
const ownText = (error: unknown): string => {
  if (!error || typeof error !== 'object') return error == null ? '' : String(error)
  const { details, message } = error as { details?: unknown; message?: unknown }
  if (typeof details === 'string' && details.trim()) return details.trim()
  if (typeof message !== 'string') return ''
  // nice-grpc: "/pkg.Service/Method UNAVAILABLE: what happened"
  return message.replace(/^\/[\w.]+\/\w+\s+/, '').trim()
}

/**
 * What went wrong, readable enough to act on: the error's own text, then
 * whatever caused it ("fetch failed: getaddrinfo ENOTFOUND api.example.com").
 * Clipped to 300 characters.
 */
export const errorReason = (error: unknown): string => {
  const parts: string[] = []
  for (let e = error, depth = 0; e && depth < 4; e = (e as { cause?: unknown }).cause, depth++) {
    const text = ownText(e)
    if (text && !parts.some((part) => part.includes(text))) parts.push(text)
    if (typeof e !== 'object') break
  }
  return clip(parts.join(': ') || 'no details')
}
