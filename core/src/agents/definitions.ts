import { claudeLimits } from './limits.js'
import { modelsForKey } from './model-list.js'
import type { AgentDefinition } from './types.js'
import { verifyAnthropicKey, verifyClaudeOAuthToken } from './verify.js'

const isClaudeOAuthToken = (key: string) => key.startsWith('sk-ant-oat')

/**
 * The oldest Claude Code whose `opus` and `sonnet` are the models listed below
 * (and in core/assets/model-list.json): an older one runs the previous ones
 * under the same names. Raise it with them, and the version in core/sandbox-image/Dockerfile.
 */
const MIN_VERSION = '2.1.354'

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
    modelPlaceholder: 'claude-opus-5-6',
    // Aliases: the CLI maps each to the latest model of that family. The previous ones go by their full ids, as the CLI lists them.
    models: [
      { id: 'opus', label: 'Opus 5.6' },
      { id: 'claude-opus-5-5', label: 'Opus 5.5' },
      { id: 'sonnet', label: 'Sonnet 5.6' },
      { id: 'claude-sonnet-5-5', label: 'Sonnet 5.5' },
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
    // There, and new enough: images and saved sandboxes keep the version they were made with.
    installed: `[ "$(printf '%s\\n' ${MIN_VERSION} "$(claude --version 2>/dev/null | cut -d' ' -f1)" | sort -V | head -n 1)" = ${MIN_VERSION} ]`,
    // An update that fails (no npm access, say) leaves the older one, which still works.
    install: 'npm install -g --no-fund --no-audit --loglevel=error @anthropic-ai/claude-code || command -v claude >/dev/null 2>&1',
    env: (credentials): Record<string, string> => ({
      ...(isClaudeOAuthToken(credentials.apiKey!)
        ? { CLAUDE_CODE_OAUTH_TOKEN: credentials.apiKey! }
        : { ANTHROPIC_API_KEY: credentials.apiKey! }),
      // Not read by Claude Code. The daemon restarts a chat's agent when its variables change,
      // so raising the version moves open chats off the older one still running in them.
      LUNAL_CLAUDE_CODE_VERSION: MIN_VERSION,
    }),
  },
  // An API key: the shared list without models the key can't use (Fable 5.2 on some plans). A subscription token can't list them.
  models: (credentials) =>
    isClaudeOAuthToken(credentials.apiKey!)
      ? Promise.resolve(null)
      : modelsForKey('claude-code', 'https://api.anthropic.com/v1/models?limit=1000', {
          'x-api-key': credentials.apiKey!,
          'anthropic-version': '2023-06-01',
        }),
  limits: (credentials) => claudeLimits(credentials.apiKey!),
  verify: (credentials) =>
    isClaudeOAuthToken(credentials.apiKey!)
      ? verifyClaudeOAuthToken('claude-code', credentials.apiKey!)
      : verifyAnthropicKey('claude-code', credentials.apiKey!),
}
