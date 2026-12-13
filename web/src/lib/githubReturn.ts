// GitHub always redirects to /github/callback; this remembers where to go after.
const KEY = 'github-return-to'

export function setGithubReturnTo(path: string) {
  try {
    sessionStorage.setItem(KEY, path)
  } catch {
    // Storage blocked: the callback falls back to the integrations settings.
  }
}

export function takeGithubReturnTo(fallback: string): string {
  try {
    const path = sessionStorage.getItem(KEY)
    sessionStorage.removeItem(KEY)
    // Only same-app paths, never a full URL.
    if (path && path.startsWith('/') && !path.startsWith('//')) return path
  } catch {
    // ignore
  }
  return fallback
}
