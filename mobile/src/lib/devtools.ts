/*
 * DevTools for the Browser's page: the same as web's (core's devtools-service),
 * in a web view of its own. The page's agent and DevTools meet in core, under
 * the sandbox's token.
 */

export interface Devtools {
  token: string
  uiVersion: string
}
export interface Target {
  id: string
  connectedAt: number
}

const ID = /^[A-Za-z0-9_-]{1,64}$/

/** Run in the page once it's loaded: says which of the connected pages it is. */
export const TELL_ID = `(() => {
  let id = null
  try { id = sessionStorage.getItem('chii-id') } catch {}
  window.ReactNativeWebView.postMessage(JSON.stringify({ source: 'lunal-page', id }))
})(); true`

/** What the page said it is: null if it couldn't tell, undefined for any other message (the page can send its own). */
export const readId = (data: string): string | null | undefined => {
  try {
    const message = JSON.parse(data) as { source?: unknown; id?: unknown } | null
    if (message?.source !== 'lunal-page') return undefined
    return typeof message.id === 'string' && ID.test(message.id) ? message.id : null
  } catch {
    return undefined
  }
}

/** The phone's own page, not one open on web in the same sandbox. The newest, if it couldn't tell which it is. */
export const targetFor = (targets: Target[], id: string | null | undefined) =>
  id === undefined ? null : id === null ? (targets[0] ?? null) : (targets.find((target) => target.id === id) ?? null)

/** DevTools for a page. `api` is core's API, as the phone reaches it. */
export const devtoolsUrl = (api: string, { token, uiVersion }: Devtools, target: Target, client: string) => {
  const base = new URL(`${api}/devtools`)
  const socket = `${base.host}${base.pathname}/${token}/client/${client}?target=${target.id}`
  return `${base.href}/ui/${uiVersion}/chii_app.html?${base.protocol === 'https:' ? 'wss' : 'ws'}=${encodeURIComponent(socket)}&rtc=false`
}

/**
 * Run before DevTools starts: made for a desktop, it's told how wide the phone
 * is, and what it asks of the window around it (its own, here) goes to the app.
 */
export const DEVTOOLS_SETUP = `(() => {
  const fit = () => {
    const meta = document.createElement('meta')
    meta.name = 'viewport'
    meta.content = 'width=device-width,initial-scale=1,maximum-scale=1,user-scalable=no'
    ;(document.head || document.documentElement).append(meta)
  }
  document.documentElement ? fit() : document.addEventListener('DOMContentLoaded', fit)
  const say = (type) => window.ReactNativeWebView.postMessage(type)
  window.addEventListener('message', (event) => {
    const data = event.data
    if (event.source !== window || !data || data.source !== 'lunal-devtools') return
    if (data.type === 'close') say('close')
    // No device sizes: the phone is one.
    if (data.type === 'device-mode' && data.enabled) window.postMessage({ source: 'lunal', type: 'device-mode', enabled: false }, '*')
  })
  // Going from one field to another isn't leaving.
  let leaving
  document.addEventListener('focusin', () => {
    clearTimeout(leaving)
    say('focus')
  })
  document.addEventListener('focusout', () => {
    clearTimeout(leaving)
    leaving = setTimeout(() => say('blur'), 150)
  })
  // The first time, Console: Elements needs more height. Then whatever was last open.
  try {
    if (!localStorage.getItem('panel-selectedTab')) localStorage.setItem('panel-selectedTab', '"console"')
  } catch {}
})(); true`
