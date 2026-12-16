/**
 * Core answers `sandbox_waking` while it brings back a task's sandbox that
 * Lunal saved while idle (for the file tree, git and the like). Queries keep
 * asking every few seconds, for about 4 minutes, and show as loading meanwhile.
 */
export const isWaking = (error: unknown) =>
  (error as { response?: { data?: { error?: { code?: string } } } } | null)?.response?.data?.error?.code === 'sandbox_waking'

/** For queries that otherwise don't retry: only while the sandbox wakes. */
export const retryWhileWaking = (failures: number, error: unknown) => isWaking(error) && failures < 80

export const wakingRetryDelay = (attempt: number, error: unknown) => (isWaking(error) ? 3000 : Math.min(1000 * 2 ** attempt, 30_000))
