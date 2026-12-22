import Storage from 'expo-sqlite/kv-store'

/*
 * Small things kept on this device (drafts, picks, the access mode), read
 * synchronously, so a screen has them on its first frame. Never keys or tokens:
 * Clerk's session is in the keychain (expo-secure-store).
 */
export const storage = {
  get: (key: string): string | null => {
    try {
      return Storage.getItemSync(key)
    } catch {
      return null
    }
  },
  keys: (): string[] => {
    try {
      return Storage.getAllKeysSync()
    } catch {
      return []
    }
  },
  set: (key: string, value: string | null) => {
    try {
      if (value === null) Storage.removeItemSync(key)
      else Storage.setItemSync(key, value)
    } catch {
      // Storage full or locked: it just isn't remembered.
    }
  },
}
