/**
 * How you signed in last time on this browser, for a "Last used" tag on the
 * sign-in page. A method is noted when you pick it and only kept once the
 * sign-in succeeds, so a Google popup you closed doesn't count.
 */
export type SignInMethod = 'apple' | 'google' | 'github' | 'email'

const LAST_KEY = 'lunal.signin.last'
/** Survives the OAuth round trip (same tab), not a closed tab. */
const PENDING_KEY = 'lunal.signin.pending'
const METHODS: readonly string[] = ['apple', 'google', 'github', 'email']

const read = (storage: Storage, key: string) => {
  try {
    const value = storage.getItem(key)
    return value && METHODS.includes(value) ? (value as SignInMethod) : null
  } catch {
    return null
  }
}

export const lastSignInMethod = () => read(localStorage, LAST_KEY)

/** Picked a method: kept if this sign-in succeeds. */
export const noteSignInAttempt = (method: SignInMethod) => {
  try {
    sessionStorage.setItem(PENDING_KEY, method)
  } catch {
    // Storage blocked: no tag next time.
  }
}

/** Signed in: the method picked becomes the last used. */
export const confirmSignIn = () => {
  const method = read(sessionStorage, PENDING_KEY)
  if (!method) return
  try {
    localStorage.setItem(LAST_KEY, method)
    sessionStorage.removeItem(PENDING_KEY)
  } catch {
    // Storage blocked: no tag next time.
  }
}
