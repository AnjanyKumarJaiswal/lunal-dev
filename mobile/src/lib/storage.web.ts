/** The web build keeps small things in the browser (see storage.ts). */
export const storage = {
  get: (key: string): string | null => {
    try {
      return localStorage.getItem(key)
    } catch {
      return null
    }
  },
  keys: (): string[] => {
    try {
      return Object.keys(localStorage)
    } catch {
      return []
    }
  },
  set: (key: string, value: string | null) => {
    try {
      if (value === null) localStorage.removeItem(key)
      else localStorage.setItem(key, value)
    } catch {
      // Private mode: it just isn't remembered.
    }
  },
}
