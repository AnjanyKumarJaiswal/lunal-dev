import { useEffect, useRef } from 'react'
import { useNavigate, useSearchParams } from 'react-router-dom'
import AppLoader from '@/components/shared/AppLoader'
import { useCompleteSlackInstall } from '@/hooks/useSlack'
import { apiErrorMessage } from '@/lib/apiError'
import { toast } from '@/lib/toast'

const RETURN_TO = '/settings/integrations/slack'

/**
 * Slack redirects here after workspace OAuth. Both the code and state are
 * single-use, so they are submitted exactly once even under React StrictMode.
 */
export default function SlackCallbackPage() {
  const [params] = useSearchParams()
  const navigate = useNavigate()
  const complete = useCompleteSlackInstall()
  const sent = useRef(false)

  useEffect(() => {
    if (sent.current) return
    sent.current = true

    const done = () => navigate(RETURN_TO, { replace: true })
    const oauthError = params.get('error')
    if (oauthError) {
      toast.error(oauthError === 'access_denied' ? 'Slack installation was cancelled.' : "Couldn't connect Slack")
      done()
      return
    }

    const code = params.get('code')
    const state = params.get('state')
    if (!code || !state) {
      toast.error('Slack connection was cancelled.')
      done()
      return
    }

    complete
      .mutateAsync({ code, state })
      .then((result) => {
        const workspace = result.installation.teamName ?? 'Slack workspace'
        if (result.warnings.length > 0) {
          toast.info(`${workspace} connected`, { description: result.warnings[0] })
        } else {
          toast.success(result.created ? `${workspace} connected` : `${workspace} reconnected`)
        }
        done()
      })
      .catch((error) => {
        toast.error("Couldn't connect Slack", { description: apiErrorMessage(error) })
        done()
      })
  }, [params, navigate, complete])

  return <AppLoader message="Connecting Slack..." />
}
