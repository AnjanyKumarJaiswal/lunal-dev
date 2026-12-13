import type { GithubStatus } from '@/hooks/useGithub'
import type { Credential, CredentialKind } from '@/hooks/useProviders'

export type StepId = 'sandbox' | 'github' | 'agent'

export interface OnboardingProgress {
  sandbox: boolean
  github: boolean
  agent: boolean
}

export function onboardingProgress(credentials: Credential[], github: GithubStatus | undefined): OnboardingProgress {
  const valid = (kind: CredentialKind) => credentials.some((c) => c.kind === kind && c.status === 'VALID')
  return {
    sandbox: valid('SANDBOX'),
    github: !!github?.configured && github.connected && !github.needsReconnect && github.installations.length > 0,
    agent: valid('AGENT'),
  }
}

export const ONBOARDING_STEPS: StepId[] = ['sandbox', 'github', 'agent']
