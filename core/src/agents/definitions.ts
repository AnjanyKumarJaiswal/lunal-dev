import { claudeLimits } from './limits.js'
import { modelsForKey } from './model-list.js'
import type { AgentDefinition } from './types.js'
import { verifyAnthropicKey, verifyClaudeOAuthToken } from './verify.js'

const isClaudeOAuthToken = (key: string) => key.startsWith('sk-ant-oat')

export const claudeCode: AgentDefinition = {
  info: {
    id: 'claude-code',
    name: 'Claude Code',
    description: 'Anthropic’s coding agent. Use an Anthropic API key or a Claude subscription token.',
    website: 'https://claude.com/claude-code',
    keysUrl: 'https://platform.claude.com/settings/keys',
    // One field holds either kind; the prefix tells them apart at run time.
    fields: [{ key: 'apiKey', label: 'API key', secret: true, required: true, placeholder: 'sk-ant-api…' }],
    primaryField: 'apiKey',
    modelPlaceholder: 'claude-opus-5-5',
    // Aliases: the CLI maps each to the latest model of that family.
    models: [
      { id: 'opus', label: 'Opus 5.5' },
      { id: 'sonnet', label: 'Sonnet 5.5' },
      { id: 'haiku', label: 'Haiku 5.5' },
    ],
    efforts: ['low', 'medium', 'high', 'xhigh', 'max'],
    defaultEffort: 'high',
    commands: [
      { name: 'compact', description: 'Summarize the conversation to free up context', hint: '[instructions]' },
      { name: 'init', description: 'Write a CLAUDE.md for this repo' },
      { name: 'review', description: 'Review the changes' },
      { name: 'security-review', description: 'Review the changes for security issues' },
      { name: 'pr-comments', description: 'Read the pull request’s comments' },
    ],
    subscription: {
      label: 'Claude subscription',
      // Lunal's CLI runs `claude setup-token` and prints just the token.
      command: 'lunal-cli login claude',
      field: {
        key: 'apiKey',
        label: 'OAuth token',
        secret: true,
        required: true,
        placeholder: 'sk-ant-oat…',
        help: 'The token it prints after you sign in (it’s copied to your clipboard too). Valid for about a year.',
      },
    },
  },
  runtime: {
    kind: 'claude-code',
    command: 'claude',
    titleModel: 'haiku',
    install: 'npm install -g --no-fund --no-audit --loglevel=error @anthropic-ai/claude-code',
    env: (credentials): Record<string, string> =>
      isClaudeOAuthToken(credentials.apiKey!)
        ? { CLAUDE_CODE_OAUTH_TOKEN: credentials.apiKey! }
        : { ANTHROPIC_API_KEY: credentials.apiKey! },
  },
  // An API key: the shared list without models the key can't use (Fable 5.2 on some plans). A subscription token can't list them.
  models: (credentials) =>
    isClaudeOAuthToken(credentials.apiKey!)
      ? Promise.resolve(null)
      : modelsForKey('claude-code', 'https://api.anthropic.com/v1/models?limit=1000', { 'x-api-key': credentials.apiKey!, 'anthropic-version': '2023-06-01' }),
  limits: (credentials) => claudeLimits(credentials.apiKey!),
  verify: (credentials) =>
    isClaudeOAuthToken(credentials.apiKey!)
      ? verifyClaudeOAuthToken('claude-code', credentials.apiKey!)
      : verifyAnthropicKey('claude-code', credentials.apiKey!),
}
