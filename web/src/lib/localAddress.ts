/**
 * Reads a local address the way you'd type it: "3000", "localhost:3000/docs",
 * "http://127.0.0.1:5173/?q=1", "0.0.0.0:8080".
 */
export const parseAddress = (input: string): { port: number; path: string } | null => {
  const text = input.trim().replace(/^https?:\/\//i, '')
  const match = /^(?:(?:localhost|127\.0\.0\.1|0\.0\.0\.0|\[::1?\]):)?(\d{1,5})(\/.*|\?.*|#.*)?$/i.exec(text)
  if (!match) return null
  const port = Number(match[1])
  if (port < 1 || port > 65535) return null
  return { port, path: match[2]?.startsWith('/') ? match[2] : `/${match[2] ?? ''}` }
}

/** A link to a server inside the sandbox ("http://localhost:4321"), which only the in-app browser can open. */
export const isLocalUrl = (href: string | undefined) =>
  !!href && /^https?:\/\/(localhost|127\.0\.0\.1|0\.0\.0\.0|\[::1?\]):\d{1,5}(\/|\?|#|$)/i.test(href)
