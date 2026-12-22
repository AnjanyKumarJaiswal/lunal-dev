import * as WebBrowser from 'expo-web-browser'
import { useState } from 'react'
import { type GithubStatus, useCompleteGithubConnection, useRefreshGithub } from '@/hooks/useGithub'
import { apiErrorMessage } from '@/lib/api'
import { haptics, notify } from '@/lib/feedback'

/** Where web's GitHub callback hands the answer back to the app (web's components/auth/ReturnToApp). */
const BACK = 'lunal://github-callback'

/** Marks a trip to GitHub as the app's, so web's callback sends it back here. Core signs what's before the mark, and ignores it. */
const fromApp = (address: string) => {
  const url = new URL(address)
  url.searchParams.set('state', `${url.searchParams.get('state') ?? ''}.app`)
  return url.toString()
}

const signedIn = (status: GithubStatus) => status.configured && status.connected && !status.needsReconnect

/**
 * Connects GitHub in the system's browser sheet: signs in, then (if no account
 * has the app yet) picks the repos. `manage` opens a page there to change them.
 */
export const useGithubConnect = () => {
  const refresh = useRefreshGithub()
  const complete = useCompleteGithubConnection()
  const [busy, setBusy] = useState(false)

  const visit = async (address: string): Promise<GithubStatus> => {
    const result = await WebBrowser.openAuthSessionAsync(fromApp(address), BACK)
    const answer = result.type === 'success' ? new URL(result.url).searchParams : null
    const code = answer?.get('code')
    const state = answer?.get('state')
    // Without a code: only the repos changed, it was closed, or it was finished on the web page.
    return code && state ? complete.mutateAsync({ code, state }) : refresh()
  }

  const run = async (trip: () => Promise<unknown>) => {
    if (busy) return
    setBusy(true)
    try {
      await trip()
    } catch (error) {
      haptics.error()
      notify("Couldn't connect GitHub", apiErrorMessage(error))
    } finally {
      setBusy(false)
    }
  }

  return {
    busy,
    connect: () =>
      run(async () => {
        // The links are signed for ten minutes: always fresh ones.
        let status = await refresh()
        if (!status.configured) return
        const before = signedIn(status)
        if (!before) status = await visit(status.connectUrl)
        if (status.configured && signedIn(status) && status.connected && !status.installations.length) {
          // The first sheet has to be gone before another opens.
          if (!before) await new Promise((resolve) => setTimeout(resolve, 700))
          status = await visit(status.installUrl)
        }
        if (signedIn(status)) haptics.success()
      }),
    /** Another account or organization. */
    install: () =>
      run(async () => {
        const status = await refresh()
        if (status.configured) await visit(status.installUrl)
      }),
    manage: (url: string) =>
      run(async () => {
        await WebBrowser.openBrowserAsync(url)
        await refresh()
      }),
  }
}
