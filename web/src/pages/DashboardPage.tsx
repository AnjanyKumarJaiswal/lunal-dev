import { Navigate } from 'react-router-dom'
import AppLoader from '@/components/shared/AppLoader'
import { useGithubStatus } from '@/hooks/useGithub'
import { useCredentials } from '@/hooks/useProviders'
import { onboardingProgress } from '@/lib/onboarding'

/** Landing route after sign-in: onboarding until everything's connected, then a new task. */
export default function DashboardPage() {
  const credentials = useCredentials()
  const github = useGithubStatus()

  if (credentials.isLoading || github.isLoading) return <AppLoader />
  const progress = onboardingProgress(credentials.data ?? [], github.data)
  // A server without the GitHub App has nothing to connect there.
  const githubDone = progress.github || github.data?.configured === false
  const ready = progress.sandbox && githubDone && progress.agent
  return <Navigate to={ready ? '/tasks/new' : '/onboarding'} replace />
}
