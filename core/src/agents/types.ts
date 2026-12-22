import type { AgentCommand, AgentKind, AgentLimits, AgentModel } from '@lunal/shared'
import type { Connector, ConnectorInfo, CredentialField, Credentials } from '../sandbox/types.js'

/**
 * A coding agent (Claude Code, Codex, ...) users connect with their own
 * model-provider key. Running it is the daemon's job, inside the sandbox.
 */
export interface AgentInfo extends ConnectorInfo {
  description: string
  website: string
  /** Where the user gets the key this agent needs. */
  keysUrl: string
  /** Shown as the model input placeholder; empty = the CLI's own default. */
  modelPlaceholder: string
  /** Models to pick from; the first is the default. */
  models: { id: string; label: string; description?: string; efforts?: string[]; defaultEffort?: string }[]
  /** Set when the shared model list covers the agent: a new key needn't wait for its first task to see them all. */
  modelsComplete?: boolean
  /** Effort levels to pick from, lowest first; empty when the agent has none. */
  efforts: string[]
  defaultEffort?: string
  /** Built-in slash commands to offer before the agent has listed its own. */
  commands?: AgentCommand[]
  /**
   * Sign in with an existing subscription instead of an API key: the user
   * runs `command` locally and pastes what it prints into `field`.
   */
  subscription?: {
    label: string
    /** npm package that provides `command`, installed first. None: `command` is an npm package's run once (`npx lunal-cli login codex`). */
    npmPackage?: string
    command: string
    field: CredentialField
  }
}

/** How the daemon runs the agent in a sandbox. */
export interface AgentRuntime {
  /** Which of the daemon's drivers runs it. */
  kind: AgentKind
  /** Its command, to check it's installed. */
  command: string
  /** A shell check that it's installed, when that isn't its command being there (an SDK, say). */
  installed?: string | ((credentials: Credentials) => string)
  /** Installs it when the sandbox doesn't have it. */
  install: string | ((credentials: Credentials) => string)
  /** `install` gets the newest version: it's run again when the sandbox's is old (see install.ts). */
  latest?: boolean
  /** The npm package, for an agent the daemon loads itself instead of running its command. */
  sdk?: string
  /** Loads what the rest needs before they're called (a registry, say). */
  prepare?(): Promise<void>
  /** The environment it needs to sign in with the user's key. */
  env(credentials: Credentials): Record<string, string>
  /** A small, cheap model for naming a task; otherwise the run's own model. */
  titleModel?: string
  /**
   * Signing in with a subscription login file (Codex's auth.json, say): the
   * agent refreshes it as it runs, which cancels the old one, so the daemon
   * sends each refreshed file back to be kept in place of the pasted one.
   */
  login?: {
    /** The login file these credentials hold; null when they're an API key. */
    content(credentials: Credentials): string | null
    /** Where it goes in the key's own folder in the sandbox (`~/.lunal/logins/<key>`), e.g. `auth.json`. */
    file: string
    /** Other files the login needs in that folder, by name (Kimi's device id and config): written as given, not sent back. */
    files?(credentials: Credentials): Record<string, string>
    /** The settings that point the agent at that folder (`env` gives none of the API key's then). */
    env(home: string): Record<string, string>
    /** These credentials with the refreshed file, or null when it isn't a login for the same account. */
    update(credentials: Credentials, content: string): Credentials | null
  }
}

export interface AgentDefinition extends Connector {
  info: AgentInfo
  runtime: AgentRuntime
  /** Reads the account's usage limits from the provider, where it has an endpoint for them. */
  limits?(credentials: Credentials): Promise<AgentLimits | null>
  /**
   * The models the key can use, read from the provider before the agent has
   * run (where their ids are the agent's own); null when they can't be. The
   * agent's own list replaces them once it runs.
   */
  models?(credentials: Credentials): Promise<AgentModel[] | null>
}
