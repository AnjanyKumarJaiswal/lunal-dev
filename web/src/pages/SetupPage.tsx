import { Link } from 'react-router-dom'
import { IconArrowRight, IconCheck } from '@/icons'
import Onboarding from '@/components/onboarding/Onboarding'
import { EmptyState } from '@/components/ui/Card'
import { Loading } from '@/components/ui/Spinner'
import { buttonClass } from '@/components/ui/classes'
import { useGithubStatus } from '@/hooks/useGithub'
import { useAgentCatalog, useCredentials, useProviderCatalog } from '@/hooks/useProviders'
import { onboardingProgress } from '@/lib/onboarding'

export default function SetupPage() {
  const providers = useProviderCatalog()
  const agents = useAgentCatalog()
  const credentials = useCredentials()
  const github = useGithubStatus()

  const loading = providers.isLoading || agents.isLoading || credentials.isLoading || github.isLoading
  const failed = providers.isError || agents.isError || credentials.isError
  const progress = onboardingProgress(credentials.data ?? [], github.data)
  const ready = progress.sandbox && progress.github && progress.agent

  return (
    <div className="mx-auto w-full max-w-2xl px-4 pt-10 pb-16 sm:pt-14">
      {loading ? (
        <Loading className="py-24" />
      ) : failed ? (
        <EmptyState title="Couldn't load your setup" description="Refresh the page to try again." className="py-24" />
      ) : ready ? (
        <EmptyState
          className="py-20"
          icon={<IconCheck className="text-success" />}
          title="You're all set"
          description="Sandbox, GitHub and agent are connected."
        >
          <Link to="/tasks/new" className={buttonClass({ variant: 'primary' })}>
            Start a task <IconArrowRight />
          </Link>
        </EmptyState>
      ) : (
        <Onboarding
          progress={progress}
          providers={providers.data!}
          agents={agents.data!}
          credentials={credentials.data!}
          github={github.data}
        />
      )}
    </div>
  )
}
