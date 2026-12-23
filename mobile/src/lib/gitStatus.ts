/** Git porcelain code → its letter, name and color. */
export const changeStyle = (status: string): { label: string; title: string; color: 'success' | 'danger' | 'info' | 'warning' } => {
  if (status === '??') return { label: 'U', title: 'Untracked', color: 'success' }
  if (status.includes('U')) return { label: '!', title: 'Conflict', color: 'danger' }
  if (status.includes('A')) return { label: 'A', title: 'Added', color: 'success' }
  if (status.includes('D')) return { label: 'D', title: 'Deleted', color: 'danger' }
  if (status.includes('R')) return { label: 'R', title: 'Renamed', color: 'info' }
  return { label: 'M', title: 'Modified', color: 'warning' }
}

/** Its code once staged or unstaged, before git says so; null when only git can tell (a conflict, a rename). */
export const restaged = (code: string, stage: boolean): string | null => {
  if (code === '??') return stage ? 'A ' : code
  const [index = ' ', tree = ' '] = code
  if (!/^[ MAD]$/.test(index) || !/^[ MD]$/.test(tree)) return null
  if (stage) return tree === ' ' ? code : index === 'A' ? (tree === 'D' ? null : 'A ') : `${tree} `
  if (index === ' ') return code
  if (index === 'A') return tree === 'D' ? null : '??'
  return tree === ' ' ? ` ${index}` : ` ${tree}`
}
