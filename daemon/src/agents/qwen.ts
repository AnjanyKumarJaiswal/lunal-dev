import { query, type CanUseTool, type EffortTier, type SDKUserMessage } from '@qwen-code/sdk'
import type { StepBody, TodoItem } from '@lunal/shared'
import { queryDriver, type OpenQuery } from './sdk-query.ts'

/* Qwen Code through its SDK, on the CLI installed in the sandbox (see sdk-query.ts). */

type Json = Record<string, unknown>
const str = (value: unknown) => (typeof value === 'string' ? value : '')

const EDIT_TOOLS = new Set(['edit', 'write_file'])

const todos = (input: Json): TodoItem[] =>
  (Array.isArray(input.todos) ? (input.todos as Json[]) : []).map((todo) => ({
    text: str(todo.content),
    state: todo.status === 'completed' ? 'done' : todo.status === 'in_progress' ? 'active' : 'pending',
  }))

/** A tool call as a step, from the tool's name and input. */
const stepOf = (name: string, input: Json): StepBody => {
  const path = str(input.file_path) || str(input.absolute_path) || str(input.path)
  switch (name) {
    case 'run_shell_command':
      return { kind: 'shell', command: str(input.command), output: '' }
    case 'read_file':
      return { kind: 'read', paths: [path] }
    case 'write_file':
      return { kind: 'edit', changes: [{ path, op: 'create' }] }
    case 'edit':
      return { kind: 'edit', changes: [{ path, op: 'modify' }] }
    case 'grep_search':
      return { kind: 'find', scope: 'code', query: str(input.pattern) }
    case 'glob':
      return { kind: 'find', scope: 'files', query: str(input.pattern) }
    case 'web_fetch':
      return { kind: 'fetch', url: str(input.url) }
    case 'web_search':
      return { kind: 'find', scope: 'web', query: str(input.query) }
    case 'todo_write':
      return { kind: 'todo', items: todos(input) }
    case 'agent':
      return { kind: 'delegate', task: str(input.description) || str(input.prompt), helper: str(input.subagent_type) || undefined, output: '' }
    default: {
      // MCP tools are named mcp__<server>__<tool>.
      const mcp = /^mcp__(.+?)__(.+)$/.exec(name)
      return mcp ? { kind: 'tool', name: mcp[2]!, source: mcp[1], input, output: '' } : { kind: 'tool', name, input, output: '' }
    }
  }
}

export const qwenDriver = queryDriver({
  name: 'Qwen Code',
  command: 'qwen',
  // Not yolo for full access: its SDK never calls canUseTool there, and its questions to the user come through it.
  modes: { full: 'default', confirm: 'default', plan: 'plan' },
  questionTool: 'ask_user_question',
  // Its SDK neither takes a message mid-turn nor says which messages a result took in.
  steers: false,
  shellTools: new Set(['run_shell_command']),
  editTools: EDIT_TOOLS,
  stepOf,
  open: (options) =>
    query({
      prompt: options.prompt as AsyncIterable<SDKUserMessage>,
      options: {
        cwd: options.cwd,
        env: options.env,
        // The sandbox's qwen, not the copy bundled in the SDK.
        pathToQwenExecutable: options.executable ?? 'qwen',
        permissionMode: options.permissionMode as 'default' | 'plan',
        includePartialMessages: true,
        canUseTool: options.canUseTool as unknown as CanUseTool,
        stderr: options.stderr,
        ...(options.resume ? { resume: options.resume } : {}),
        ...(options.model ? { model: options.model } : {}),
        ...(options.effort ? { effort: options.effort as EffortTier } : {}),
      },
    }) as unknown as OpenQuery,
})
