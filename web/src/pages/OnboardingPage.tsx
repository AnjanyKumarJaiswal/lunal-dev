import { useNavigate } from 'react-router-dom'
import OnboardingScreen from '@/components/onboarding/OnboardingScreen'
import { useGetMe } from '@/hooks/useMe'
import { dismissOnboarding } from '@/hooks/useOnboarding'
import NewTaskPage from '@/pages/NewTaskPage'

/**
 * Onboarding, over the new task page: new accounts are sent here first, and accounts
 * missing something since (no agent, sandbox or GitHub) come back. Finishing
 * goes to a new task. Closing it (× or a click outside) goes there too, and the
 * sidebar's card brings it back.
 */
export default function OnboardingPage() {
  const { data: me } = useGetMe()
  const navigate = useNavigate()
  if (!me) return null
  return (
    <>
      <NewTaskPage backdrop />
      <OnboardingScreen
        me={me}
        onFinished={() => navigate('/tasks/new', { replace: true })}
        onClose={() => {
          dismissOnboarding(me.id)
          navigate('/tasks/new', { replace: true })
        }}
      />
    </>
  )
}
