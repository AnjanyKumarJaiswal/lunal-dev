/** What's been opened in a task's Browser, newest first. */
export const readAddresses = (saved: string): string[] => {
  try {
    const list: unknown = JSON.parse(saved)
    return Array.isArray(list) ? list.filter((item): item is string => typeof item === 'string') : []
  } catch {
    return []
  }
}

const KEPT = 6
export const withAddress = (list: string[], address: string) => [address, ...list.filter((item) => item !== address)].slice(0, KEPT)

/** Where dev servers usually are: Next and others, Vite, and the common ones after them. */
const USUAL = [3000, 5173, 8080, 8000, 4321].map((port) => `localhost:${port}`)

/** What to offer under the address: all of it until something's typed, then what has it in it. */
export const addressesFor = (recent: string[], typed: string) => {
  const text = typed
    .trim()
    .toLowerCase()
    .replace(/^https?:\/\//, '')
  const has = (address: string) => address.toLowerCase().includes(text)
  return { recent: recent.filter(has), usual: USUAL.filter((address) => !recent.includes(address) && has(address)) }
}
