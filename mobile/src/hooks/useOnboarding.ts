import { useEnvironments } from '@/hooks/useEnvironments'
import { useGithubStatus, type GithubStatus } from '@/hooks/useGithub'
import type { MeUser } from '@/hooks/useMe'
import { useCredentials } from '@/hooks/useProviders'
import { storage } from '@/lib/storage'

export type OnboardingStep = 'heard' | 'github' | 'agent' | 'sandbox' | 'environment' | 'star'
export const ONBOARDING_STEPS: OnboardingStep[] = ['heard', 'github', 'agent', 'sandbox', 'environment', 'star']

/** GitHub is connected and Lunal is installed on at least one account. */
export const githubReady = (github: GithubStatus | undefined) =>
  !!github?.configured && github.connected && !github.needsReconnect && github.installations.length > 0

/** Which onboarding steps are done. The star step is only ever done by finishing. */
export function useOnboardingSteps(me: MeUser | null | undefined) {
  const credentials = useCredentials()
  const github = useGithubStatus()
  const environments = useEnvironments()
  const loading = credentials.isLoading || github.isLoading || environments.isLoading
  const has = (kind: 'AGENT' | 'SANDBOX') => !!credentials.data?.some((c) => c.kind === kind && c.status === 'VALID')
  const done: Record<OnboardingStep, boolean> = {
    heard: !!me?.heardFrom,
    // A server without the GitHub App has nothing to connect.
    github: githubReady(github.data) || github.data?.configured === false,
    agent: has('AGENT'),
    sandbox: has('SANDBOX'),
    environment: (environments.data?.length ?? 0) > 0,
    star: false,
  }
  return { loading, done, next: ONBOARDING_STEPS.find((id) => !done[id]) ?? 'star' }
}

const dismissedKey = (userId: string) => `lunal.onboarding-dismissed.${userId}`
/** Closed once: the app stops opening onboarding by itself for this account, on this phone. */
export const isOnboardingDismissed = (userId: string) => storage.get(dismissedKey(userId)) === '1'
export const dismissOnboarding = (userId: string) => storage.set(dismissedKey(userId), '1')
