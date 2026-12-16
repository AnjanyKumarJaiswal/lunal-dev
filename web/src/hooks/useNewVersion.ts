import { useEffect, useState } from 'react'

const EVERY_MS = 5 * 60_000

/**
 * The version of the app now live, once it differs from the one running here:
 * read from /version.json every few minutes and when the tab comes back. Null
 * until then, and in dev (unless the URL has ?preview-update).
 */
export const useNewVersion = () => {
  // In dev, ?preview-update shows the card with a made-up next version, to see how it looks.
  const [live, setLive] = useState<string | null>(() =>
    !import.meta.env.PROD && new URLSearchParams(window.location.search).has('preview-update') ? `${__APP_VERSION__}-next` : null,
  )

  useEffect(() => {
    if (!import.meta.env.PROD) return
    let stopped = false
    const check = async () => {
      if (document.visibilityState !== 'visible') return
      try {
        const response = await fetch('/version.json', { cache: 'no-store' })
        if (!response.ok) return
        const { version, build } = (await response.json()) as { version?: string; build?: string }
        if (!stopped && build && build !== __APP_BUILD__) setLive(version ?? build)
      } catch {
        // Offline or mid-deploy: try again next time.
      }
    }
    const timer = window.setInterval(check, EVERY_MS)
    document.addEventListener('visibilitychange', check)
    void check()
    return () => {
      stopped = true
      window.clearInterval(timer)
      document.removeEventListener('visibilitychange', check)
    }
  }, [])

  return live
}
