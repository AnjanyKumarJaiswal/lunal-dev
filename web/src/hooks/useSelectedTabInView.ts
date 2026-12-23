import { useEffect, type RefObject } from 'react'

/**
 * Scrolls a row of tabs sideways to show the selected one when it changes (a new
 * tab, picked elsewhere), if it's out of sight. On a phone few tabs fit.
 */
export function useSelectedTabInView(list: RefObject<HTMLElement | null>, selected: string | null | undefined) {
  useEffect(() => {
    const row = list.current
    const tab = row?.querySelector<HTMLElement>('[role="tab"][aria-selected="true"]')?.parentElement
    if (!row || !tab) return
    const rowRect = row.getBoundingClientRect()
    const tabRect = tab.getBoundingClientRect()
    // Its start first: a tab wider than the row shows its icon and the start of its name.
    if (tabRect.left < rowRect.left || tabRect.width >= rowRect.width)
      row.scrollBy({ left: tabRect.left - rowRect.left, behavior: 'smooth' })
    else if (tabRect.right > rowRect.right) row.scrollBy({ left: tabRect.right - rowRect.right + 8, behavior: 'smooth' })
  }, [list, selected])
}
