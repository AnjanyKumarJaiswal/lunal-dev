// The shared GHCR image is for other providers. Older clients and saved
// environments can still send it explicitly, with a tag, digest, or both.
export const DEFAULT_RUNTIME = 'node24'
const sharedImage = /^ghcr\.io\/rinkitadhana\/lunal\/sandbox(?:[:@]|$)/i

export function vercelSource(template?: string, snapshot?: string) {
  if (snapshot) return { source: { type: 'snapshot' as const, snapshotId: snapshot } }
  const value = template?.trim()
  if (!value || sharedImage.test(value)) return { runtime: DEFAULT_RUNTIME }
  return value.includes('/') ? { image: value } : { runtime: value }
}
