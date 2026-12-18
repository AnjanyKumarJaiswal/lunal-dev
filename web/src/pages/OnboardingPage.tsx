import { useNavigate } from 'react-router-dom'
import OnboardingScreen from '@/components/onboarding/OnboardingScreen'
import { useGetMe } from '@/hooks/useMe'

/**
 * Onboarding, inside the app: new accounts are sent here first, and accounts
 * missing something since (no agent, sandbox or GitHub) come back. Finishing
 * goes to a new task.
 */
export default function OnboardingPage() {
  const { data: me } = useGetMe()
  const navigate = useNavigate()
  if (!me) return null
  return <OnboardingScreen me={me} onFinished={() => navigate('/tasks/new', { replace: true })} />
}
