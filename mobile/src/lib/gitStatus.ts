import type { Colors } from '@/lib/theme'

/** Git porcelain code → its letter, name and color. */
export const changeStyle = (status: string): { label: string; title: string; color: keyof Colors } => {
  if (status === '??') return { label: 'U', title: 'Untracked', color: 'success' }
  if (status.includes('U')) return { label: '!', title: 'Conflict', color: 'danger' }
  if (status.includes('A')) return { label: 'A', title: 'Added', color: 'success' }
  if (status.includes('D')) return { label: 'D', title: 'Deleted', color: 'danger' }
  if (status.includes('R')) return { label: 'R', title: 'Renamed', color: 'info' }
  return { label: 'M', title: 'Modified', color: 'warning' }
}
