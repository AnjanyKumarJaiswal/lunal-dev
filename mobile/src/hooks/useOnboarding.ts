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

/**
 * Which onboarding steps are done. The star step is only ever done by finishing.
 * `missing`: those known not to be: one whose answer couldn't be loaded isn't in it.
 */
export function useOnboardingSteps(me: MeUser | null | undefined) {
  const credentials = useCredentials()
  const github = useGithubStatus()
  const environments = useEnvironments()
  // The first answers only: trying again after a failure isn't loading, or a screen that
  // waits for this and asks again when it opens would go back and forth for good.
  const loading = [credentials, github, environments].some((query) => query.isLoading && !query.errorUpdateCount)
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
  const known: Partial<Record<OnboardingStep, boolean>> = {
    github: !!github.data,
    agent: !!credentials.data,
    sandbox: !!credentials.data,
    environment: !!environments.data,
  }
  return {
    loading,
    done,
    missing: ONBOARDING_STEPS.filter((id) => known[id] && !done[id]),
    next: ONBOARDING_STEPS.find((id) => !done[id]) ?? 'star',
  }
}

const dismissedKey = (userId: string) => `lunal.onboarding-dismissed.${userId}`
/** Closed once: the app stops opening onboarding by itself for this account, on this phone. */
export const isOnboardingDismissed = (userId: string) => storage.get(dismissedKey(userId)) === '1'
export const dismissOnboarding = (userId: string) => storage.set(dismissedKey(userId), '1')
