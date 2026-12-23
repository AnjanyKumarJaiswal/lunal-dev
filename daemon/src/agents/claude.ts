import { query, type CanUseTool, type EffortLevel, type SDKUserMessage } from '@anthropic-ai/claude-agent-sdk'
import type { StepBody, TodoItem } from '@lunal/shared'
import { describeLunalTool, goesAhead, LOOKING_TOOLS, lunalServer, lunalStep, SERVER } from './lunal-tools.ts'
import { queryDriver, type OpenQuery } from './sdk-query.ts'

/* Claude Code through its Agent SDK, on the CLI installed in the sandbox (see sdk-query.ts). */

type Json = Record<string, unknown>
const str = (value: unknown) => (typeof value === 'string' ? value : '')

const EDIT_TOOLS = new Set(['Edit', 'Write', 'MultiEdit', 'NotebookEdit'])

/** A tool call as a step, from the tool's name and input. */
const stepOf = (name: string, input: Json): StepBody => {
  switch (name) {
    case 'Bash':
      return { kind: 'shell', command: str(input.command), output: '' }
    case 'Read':
      return { kind: 'read', paths: [str(input.file_path)] }
    case 'Edit':
    case 'MultiEdit':
    case 'NotebookEdit':
      return { kind: 'edit', changes: [{ path: str(input.file_path) || str(input.notebook_path), op: 'modify' }] }
    case 'Write':
      return { kind: 'edit', changes: [{ path: str(input.file_path), op: 'create' }] }
    case 'Grep':
      return { kind: 'find', scope: 'code', query: str(input.pattern) }
    case 'Glob':
      return { kind: 'find', scope: 'files', query: str(input.pattern) }
    case 'WebSearch':
      return { kind: 'find', scope: 'web', query: str(input.query) }
    case 'WebFetch':
      return { kind: 'fetch', url: str(input.url) }
    case 'TodoWrite':
      return { kind: 'todo', items: todos(input) }
    case 'Task':
    case 'Agent':
      return {
        kind: 'delegate',
        task: str(input.description) || str(input.prompt),
        helper: str(input.subagent_type) || undefined,
        output: '',
      }
    default: {
      const ours = lunalStep(name, input)
      if (ours) return ours
      // MCP tools are named mcp__<server>__<tool>.
      const mcp = /^mcp__(.+?)__(.+)$/.exec(name)
      return mcp ? { kind: 'tool', name: mcp[2]!, source: mcp[1], input, output: '' } : { kind: 'tool', name, input, output: '' }
    }
  }
}

const todos = (input: Json): TodoItem[] =>
  (Array.isArray(input.todos) ? (input.todos as Json[]) : []).map((todo) => ({
    text: str(todo.content),
    state: todo.status === 'completed' ? 'done' : todo.status === 'in_progress' ? 'active' : 'pending',
  }))

/** Root (Modal runs sandboxes as root); Claude Code won't skip permission checks there. */
const isRoot = process.getuid?.() === 0

export const claudeDriver = queryDriver({
  name: 'Claude Code',
  command: 'claude',
  // Full access skips permission checks; canUseTool still gets Claude's questions to the user (AskUserQuestion).
  // Claude Code refuses to skip them as root, so there it's the default mode, with canUseTool allowing everything.
  modes: { full: isRoot ? 'default' : 'bypassPermissions', confirm: 'default', plan: 'plan' },
  questionTool: 'AskUserQuestion',
  steers: true,
  shellTools: new Set(['Bash']),
  editTools: EDIT_TOOLS,
  stepOf,
  describeTool: describeLunalTool,
  goesAhead,
  open: (options) =>
    query({
      prompt: options.prompt as AsyncIterable<SDKUserMessage>,
      options: {
        cwd: options.cwd,
        // We are in a sandbox: tells Claude Code so, for its checks that depend on it.
        env: { ...options.env, IS_SANDBOX: '1' },
        ...(options.executable ? { pathToClaudeCodeExecutable: options.executable } : {}),
        permissionMode: options.permissionMode as 'default' | 'plan' | 'bypassPermissions',
        // Lets full access skip permission checks, now or when the conversation switches to it.
        // Never as root: Claude Code exits with "--dangerously-skip-permissions cannot be used
        // with root/sudo privileges" (Modal, for one, runs sandboxes as root whatever the image says).
        allowDangerouslySkipPermissions: !isRoot,
        includePartialMessages: true,
        // The user's terminals and the sandbox's desktop. Looking never asks; typing and clicking do, unless access is full.
        mcpServers: { [SERVER]: lunalServer(options.access) },
        allowedTools: LOOKING_TOOLS.map((name) => `mcp__${SERVER}__${name}`),
        canUseTool: options.canUseTool as unknown as CanUseTool,
        stderr: options.stderr,
        ...(options.resume ? { resume: options.resume } : {}),
        ...(options.model ? { model: options.model } : {}),
        ...(options.effort ? { effort: options.effort as EffortLevel } : {}),
      },
    }) as unknown as OpenQuery,
})
