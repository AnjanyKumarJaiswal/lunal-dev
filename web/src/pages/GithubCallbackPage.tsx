import { useEffect, useRef } from 'react'
import { useNavigate, useSearchParams } from 'react-router-dom'
import AppLoader from '@/components/shared/AppLoader'
import { useCompleteGithubConnection, useRefreshGithub } from '@/hooks/useGithub'
import { apiErrorMessage } from '@/lib/apiError'
import { setGithubReturnTo, takeGithubReturnTo } from '@/lib/githubReturn'
import { toast } from '@/lib/toast'

/**
 * GitHub redirects here after OAuth or after installing the app. The code is
 * single-use, so it's sent to the API exactly once (StrictMode runs effects twice).
 */
export default function GithubCallbackPage() {
  const [params] = useSearchParams()
  const navigate = useNavigate()
  const complete = useCompleteGithubConnection()
  const refresh = useRefreshGithub()
  const sent = useRef(false)

  useEffect(() => {
    if (sent.current) return
    sent.current = true

    const code = params.get('code')
    const state = params.get('state')
    const returnTo = takeGithubReturnTo('/settings/integrations/github')
    const done = () => navigate(returnTo, { replace: true })

    if (!code || !state) {
      if (!params.get('installation_id')) {
        toast.error('GitHub connection was cancelled.')
        done()
        return
      }
      // Installed, or its repos changed, without a new sign-in: reload and say what's left.
      const updated = params.get('setup_action') === 'update'
      const label = updated ? 'GitHub repos updated' : 'GitHub App installed'
      refresh()
        .then((status) => {
          if (status.configured && status.connected && !status.needsReconnect) toast.success(label)
          else toast.info('GitHub App installed', { description: 'Click Connect GitHub to finish.' })
        })
        .catch(() => toast.info(label))
        .finally(done)
      return
    }

    complete
      .mutateAsync({ code, state })
      .then((status) => {
        // Signed in but no repos yet: straight on to GitHub's repo picker, which comes back here after.
        if (status.configured && status.connected && !status.needsReconnect && status.installations.length === 0) {
          setGithubReturnTo(returnTo)
          window.location.replace(status.installUrl)
          return
        }
        toast.success('GitHub connected')
        done()
      })
      .catch((error) => {
        toast.error("Couldn't connect GitHub", { description: apiErrorMessage(error) })
        done()
      })
  }, [params, navigate, complete, refresh])

  return <AppLoader message="Connecting GitHub..." />
}
