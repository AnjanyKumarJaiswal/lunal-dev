import { useGithubStatus } from '@/hooks/useGithub'
import type { MeUser } from '@/hooks/useMe'
import { useCredentials } from '@/hooks/useProviders'
import { useEnvironments } from '@/hooks/useEnvironments'
import { onboardingProgress } from '@/lib/onboarding'

export type OnboardingStep = 'heard' | 'github' | 'agent' | 'sandbox' | 'environment' | 'star'
export const ONBOARDING_STEPS: OnboardingStep[] = ['heard', 'github', 'agent', 'sandbox', 'environment', 'star']

export const ONBOARDING_STEP_LABELS: Record<OnboardingStep, string> = {
  heard: 'Where you heard of Lunal',
  github: 'Connect GitHub',
  agent: 'Add a coding agent',
  sandbox: 'Choose a sandbox provider',
  environment: 'Add an environment',
  star: 'Star Lunal on GitHub',
}

/** Which onboarding steps are done. The star step is only ever done by finishing. */
export function useOnboardingSteps(me: MeUser | null | undefined) {
  const credentials = useCredentials()
  const github = useGithubStatus()
  const environments = useEnvironments()
  const loading = credentials.isLoading || github.isLoading || environments.isLoading
  const progress = onboardingProgress(credentials.data ?? [], github.data)
  const done: Record<OnboardingStep, boolean> = {
    heard: !!me?.heardFrom,
    // A server without the GitHub App has nothing to connect.
    github: progress.github || github.data?.configured === false,
    agent: progress.agent,
    sandbox: progress.sandbox,
    environment: (environments.data?.length ?? 0) > 0,
    star: false,
  }
  const next = ONBOARDING_STEPS.find((id) => !done[id]) ?? 'star'
  const count = ONBOARDING_STEPS.filter((id) => done[id]).length
  return { loading, done, next, count, total: ONBOARDING_STEPS.length }
}

// Closed (× or a click outside): the app stops sending this account to onboarding, in this browser.
const dismissedKey = (userId: string) => `onboarding-dismissed:${userId}`

export const isOnboardingDismissed = (userId: string) => {
  try {
    return localStorage.getItem(dismissedKey(userId)) === '1'
  } catch {
    return false
  }
}

export const dismissOnboarding = (userId: string) => {
  try {
    localStorage.setItem(dismissedKey(userId), '1')
  } catch {
    // Storage blocked: it opens again next time.
  }
}
