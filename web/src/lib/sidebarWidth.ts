/** The task sidebar's width on wide screens: dragged by the user, remembered per browser. */

export const SIDEBAR_WIDTH_KEY = 'task-sidebar-width'
export const SIDEBAR_MIN = 280
export const SIDEBAR_DEFAULT = 400
/** At most this share of the window, so the main view keeps room. */
const SIDEBAR_MAX_SHARE = 0.6

export const clampSidebar = (width: number) =>
  Math.round(Math.min(Math.max(width, SIDEBAR_MIN), Math.max(SIDEBAR_MIN, window.innerWidth * SIDEBAR_MAX_SHARE)))

export const readSidebarWidth = () => {
  try {
    const saved = Number(localStorage.getItem(SIDEBAR_WIDTH_KEY))
    return saved ? clampSidebar(saved) : SIDEBAR_DEFAULT
  } catch {
    return SIDEBAR_DEFAULT
  }
}
