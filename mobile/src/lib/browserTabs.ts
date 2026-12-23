/** A task's Browser tabs, in the order they were opened. An empty address is a new tab. */
export interface BrowserTab {
  id: string
  address: string
  /** The page's title, once it has said one. */
  title: string
}
export interface Tabs {
  tabs: BrowserTab[]
  /** Latest first: the first is the one on the screen. */
  used: string[]
}

/** How many keep their page while another is on the screen: each is a web page's worth of memory. The rest load again when shown. */
const ALIVE = 4

const text = (value: unknown) => (typeof value === 'string' ? value : '')

/** What was open last time; null if nothing was. */
export const readTabs = (saved: string): Tabs | null => {
  try {
    const { tabs, active } = JSON.parse(saved) as { tabs?: unknown; active?: unknown }
    if (!Array.isArray(tabs)) return null
    const list = (tabs as Partial<BrowserTab>[])
      .filter((tab) => text(tab?.id))
      .map((tab) => ({ id: text(tab.id), address: text(tab.address), title: text(tab.title) }))
    if (!list.length) return null
    return { tabs: list, used: [list.some((tab) => tab.id === active) ? text(active) : list[0]!.id] }
  } catch {
    return null
  }
}
export const writeTabs = ({ tabs, used }: Tabs) => JSON.stringify({ tabs, active: used[0] })

export const showTab = (state: Tabs, id: string): Tabs =>
  state.used[0] === id ? state : { ...state, used: [id, ...state.used.filter((other) => other !== id)].slice(0, ALIVE) }

/** Goes to the tab that has it open already (one new tab is enough, too), or to another with it. */
export const openTab = (state: Tabs, address: string, id: string): Tabs => {
  const open = state.tabs.find((tab) => tab.address === address)
  return open ? showTab(state, open.id) : showTab({ ...state, tabs: [...state.tabs, { id, address, title: '' }] }, id)
}

/** The one used before it shows, or its neighbor. There's always a tab: `id` is for a new one after the last. */
export const closeTab = (state: Tabs, closed: string, id: string): Tabs => {
  const at = state.tabs.findIndex((tab) => tab.id === closed)
  if (at < 0) return state
  const tabs = state.tabs.filter((tab) => tab.id !== closed)
  if (!tabs.length) return newTabs(id)
  const used = state.used.filter((other) => other !== closed)
  return { tabs, used: used.length ? used : [tabs[Math.min(at, tabs.length - 1)]!.id] }
}

export const newTabs = (id: string, address = ''): Tabs => ({ tabs: [{ id, address, title: '' }], used: [id] })

export const changeTab = (state: Tabs, id: string, change: Partial<Omit<BrowserTab, 'id'>>): Tabs => {
  const tab = state.tabs.find((other) => other.id === id)
  if (!tab) return state
  const next = { ...tab, ...change }
  return next.address === tab.address && next.title === tab.title
    ? state
    : { ...state, tabs: state.tabs.map((other) => (other === tab ? next : other)) }
}

/** Run in a page once it's loaded: its icon, as it is in the page (the phone itself may not be let in to fetch it). */
export const TELL_ICON = `(async () => {
  try {
    const links = document.querySelectorAll('link[rel~="icon"], link[rel="apple-touch-icon"]')
    const response = await fetch(links.length ? links[links.length - 1].href : '/favicon.ico')
    const blob = await response.blob()
    if (!response.ok || !blob.type.startsWith('image/') || blob.size > 150000) return
    const reader = new FileReader()
    reader.onload = () => window.ReactNativeWebView.postMessage(JSON.stringify({ source: 'lunal-icon', icon: reader.result }))
    reader.readAsDataURL(blob)
  } catch {}
})(); true`

/** The icon in such a message; null for any other. */
export const readIcon = (data: string): string | null => {
  if (data.length > 250_000) return null
  try {
    const message = JSON.parse(data) as { source?: unknown; icon?: unknown } | null
    return message?.source === 'lunal-icon' && typeof message.icon === 'string' && /^data:image\/[\w.+-]+;base64,/.test(message.icon)
      ? message.icon
      : null
  } catch {
    return null
  }
}
