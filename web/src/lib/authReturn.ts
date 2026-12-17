// The landing page sends signed-out visitors to /auth?redirect_url=<its pricing
// section>, and expects them back there once they're signed in. Sign-in can
// leave this page (Google, GitHub), so the address is kept in sessionStorage.
const KEY = 'auth-return-to'

// Only Lunal's own website, never an address someone put in a link.
const isLandingUrl = (url: string) => {
  try {
    const { origin } = new URL(url)
    return origin === 'https://lunal.cloud' || (import.meta.env.DEV && origin === 'http://localhost:4321')
  } catch {
    return false
  }
}

export function rememberAuthReturnTo(url: string | null) {
  if (!url || !isLandingUrl(url)) return
  try {
    sessionStorage.setItem(KEY, url)
  } catch {
    // Storage blocked: sign-in lands on the dashboard as usual.
  }
}

/** The kept address, if there is one, without clearing it. */
export function peekAuthReturnTo(): string | null {
  try {
    const url = sessionStorage.getItem(KEY)
    return url && isLandingUrl(url) ? url : null
  } catch {
    return null
  }
}

/** The kept address, cleared so it only brings someone back once. */
export function takeAuthReturnTo(): string | null {
  const url = peekAuthReturnTo()
  try {
    sessionStorage.removeItem(KEY)
  } catch {
    // ignore
  }
  return url
}
