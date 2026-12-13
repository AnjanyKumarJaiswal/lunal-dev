import { Navigate } from 'react-router-dom'
import AppLoader from '@/components/shared/AppLoader'
import { useGithubStatus } from '@/hooks/useGithub'
import { useCredentials } from '@/hooks/useProviders'
import { onboardingProgress } from '@/lib/onboarding'

/** Landing route after sign-in: setup until everything's connected, then a new task. */
export default function DashboardPage() {
  const credentials = useCredentials()
  const github = useGithubStatus()

  if (credentials.isLoading || github.isLoading) return <AppLoader />
  const progress = onboardingProgress(credentials.data ?? [], github.data)
  const ready = progress.sandbox && progress.github && progress.agent
  return <Navigate to={ready ? '/tasks/new' : '/setup'} replace />
}
