import { useEffect, useRef } from 'react'
import { useNavigate, useSearchParams } from 'react-router-dom'
import AppLoader from '@/components/shared/AppLoader'
import { useCompleteGithubConnection } from '@/hooks/useGithub'
import { apiErrorMessage } from '@/lib/apiError'
import { takeGithubReturnTo } from '@/lib/githubReturn'
import { toast } from '@/lib/toast'

/**
 * GitHub redirects here after OAuth or after installing the app. The code is
 * single-use, so it's sent to the API exactly once (StrictMode runs effects twice).
 */
export default function GithubCallbackPage() {
  const [params] = useSearchParams()
  const navigate = useNavigate()
  const complete = useCompleteGithubConnection()
  const sent = useRef(false)

  useEffect(() => {
    if (sent.current) return
    sent.current = true

    const code = params.get('code')
    const state = params.get('state')
    const returnTo = takeGithubReturnTo('/settings/integrations/github')
    const done = () => navigate(returnTo, { replace: true })

    if (!code || !state) {
      // Installed with "Request user authorization" off, or the user cancelled.
      if (params.get('installation_id')) toast.info('GitHub App installed', { description: 'Click Connect GitHub to finish.' })
      else toast.error('GitHub connection was cancelled.')
      done()
      return
    }

    complete
      .mutateAsync({ code, state })
      .then(() => toast.success('GitHub connected'))
      .catch((error) => toast.error("Couldn't connect GitHub", { description: apiErrorMessage(error) }))
      .finally(done)
  }, [params, navigate, complete])

  return <AppLoader message="Connecting GitHub..." />
}
