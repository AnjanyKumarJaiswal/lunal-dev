import type { FileChange } from '@lunal/shared'
import type { ComponentProps } from 'react'
import type Icon from '@/components/Icon'
import type { WorkStep } from '@/components/tasks/timeline'

// What a step did, in web's words (web/src/components/tasks/run/StepRow.tsx).

export type Glyph = Pick<ComponentProps<typeof Icon>, 'ios' | 'md'>
export const GLYPHS = {
  shell: { ios: 'terminal', md: 'terminal' },
  edit: { ios: 'square.and.pencil', md: 'edit_document' },
  read: { ios: 'doc.text', md: 'description' },
  files: { ios: 'doc.text.magnifyingglass', md: 'find_in_page' },
  search: { ios: 'magnifyingglass', md: 'search' },
  web: { ios: 'globe', md: 'language' },
  robot: { ios: 'robot', md: 'smart_toy' },
  click: { ios: 'cursorarrow.click', md: 'ads_click' },
  tool: { ios: 'wrench.and.screwdriver', md: 'build' },
  list: { ios: 'checklist', md: 'checklist' },
} satisfies Record<string, Glyph>

const base = (path: string) => path.split('/').filter(Boolean).at(-1) ?? path

const CHANGE_VERB: Record<FileChange['op'], [string, string]> = {
  create: ['Creating', 'Created'],
  modify: ['Editing', 'Edited'],
  delete: ['Deleting', 'Deleted'],
  move: ['Moving', 'Moved'],
}

/** Lunal's own tools, said as what they do: [while it runs, after, on what]. Null for any other tool. */
const lunalTool = (step: Extract<WorkStep, { kind: 'tool' }>): [string, string, string] | null => {
  const input = (typeof step.input === 'object' && step.input !== null ? step.input : {}) as Record<string, unknown>
  const text = (key: string) => (input[key] === undefined ? '' : String(input[key]))
  const at = `${text('x')}, ${text('y')}`
  switch (`${step.source}.${step.name}`) {
    case 'terminal.list':
      return ['Checking your terminals', 'Checked your terminals', '']
    case 'terminal.read':
      return ['Reading your terminal', 'Read your terminal', '']
    case 'terminal.type':
      return ['Typing in your terminal', 'Typed in your terminal', text('text')]
    case 'terminal.press_key':
      return ['Pressing in your terminal', 'Pressed in your terminal', text('key')]
    case 'preview.link':
      return ['Getting a public link', 'Got a public link', `port ${text('port')}`]
    case 'desktop.start':
      return ['Starting the desktop', 'Started the desktop', '']
    case 'desktop.screenshot':
      return ['Looking at the desktop', 'Looked at the desktop', '']
    case 'desktop.open_url':
      return ['Opening on the desktop', 'Opened on the desktop', text('url')]
    case 'desktop.click':
      return ['Clicking on the desktop', 'Clicked on the desktop', at]
    case 'desktop.drag':
      return ['Dragging on the desktop', 'Dragged on the desktop', `${at} → ${text('to_x')}, ${text('to_y')}`]
    case 'desktop.scroll':
      return ['Scrolling the desktop', 'Scrolled the desktop', Number(input.notches) < 0 ? 'up' : 'down']
    case 'desktop.type':
      return ['Typing on the desktop', 'Typed on the desktop', text('text')]
    case 'desktop.press_key':
      return ['Pressing on the desktop', 'Pressed on the desktop', text('keys')]
    default:
      return null
  }
}

const upper = (text: string) => text.charAt(0).toUpperCase() + text.slice(1)

/** A verb (present while it runs, past after), what it did it to, and its icon. */
export const describeStep = (step: WorkStep): { verb: string; subject: string; glyph: Glyph } => {
  const tense = (now: string, past: string) => (step.state === 'running' ? now : past)
  switch (step.kind) {
    case 'shell':
      return { verb: tense('Running', 'Ran'), subject: step.command, glyph: GLYPHS.shell }
    case 'edit': {
      const ops = new Set(step.changes.map((change) => change.op))
      const [now, past] = ops.size === 1 ? CHANGE_VERB[[...ops][0]!] : CHANGE_VERB.modify
      const names = step.changes.map((change) => base(change.path))
      return {
        verb: tense(now, past),
        subject: names.length > 2 ? `${names.slice(0, 2).join(', ')} +${names.length - 2}` : names.join(', '),
        glyph: GLYPHS.edit,
      }
    }
    case 'read':
      return { verb: tense('Reading', 'Read'), subject: step.paths.map(base).join(', '), glyph: GLYPHS.read }
    case 'find':
      if (step.scope === 'web') return { verb: tense('Searching the web', 'Searched the web'), subject: step.query, glyph: GLYPHS.web }
      if (step.scope === 'files') return { verb: tense('Finding files', 'Found files'), subject: step.query, glyph: GLYPHS.files }
      return { verb: tense('Searching', 'Searched'), subject: step.query, glyph: GLYPHS.search }
    case 'fetch':
      return { verb: tense('Fetching', 'Fetched'), subject: step.url, glyph: GLYPHS.web }
    case 'delegate':
      return { verb: tense('Delegating', 'Delegated'), subject: step.task, glyph: GLYPHS.robot }
    case 'tool': {
      const desktop = step.source === 'desktop' || step.source === 'computer'
      const ours = lunalTool(step)
      if (ours)
        return {
          verb: tense(ours[0], ours[1]),
          subject: ours[2],
          glyph: desktop ? GLYPHS.click : step.source === 'preview' ? GLYPHS.web : GLYPHS.shell,
        }
      return { verb: upper(step.name.replace(/_/g, ' ')), subject: step.source ?? '', glyph: desktop ? GLYPHS.click : GLYPHS.tool }
    }
  }
}

/** There's more to see under it: output, a diff, what a tool was given. */
export const isExpandable = (step: WorkStep) =>
  step.kind === 'shell'
    ? !!step.output || !!step.error || step.command.length > 40
    : step.kind === 'edit'
      ? step.changes.some((change) => change.diff) || step.changes.length > 1
      : step.kind === 'delegate' || step.kind === 'tool' || (step.kind === 'read' && step.paths.length > 1) || !!step.error

const OLD_LABELS: Record<string, [string, Glyph]> = {
  Bash: ['Run', GLYPHS.shell],
  BashOutput: ['Check output', GLYPHS.shell],
  KillShell: ['Stop', GLYPHS.shell],
  Read: ['Read', GLYPHS.read],
  Edit: ['Edit', GLYPHS.edit],
  MultiEdit: ['Edit', GLYPHS.edit],
  Write: ['Write', GLYPHS.edit],
  NotebookEdit: ['Edit notebook', GLYPHS.edit],
  Grep: ['Search', GLYPHS.search],
  Glob: ['Find files', GLYPHS.files],
  WebFetch: ['Fetch', GLYPHS.web],
  WebSearch: ['Search the web', GLYPHS.web],
  TodoWrite: ['Update plan', GLYPHS.list],
  Task: ['Subagent', GLYPHS.robot],
}

/** A tool call from before runs: its name in words. */
export const describeOldStep = (name: string): [string, Glyph] => {
  const mcp = /^mcp__(.+?)__(.+)$/.exec(name)
  if (mcp) return [upper(mcp[2]!.replace(/_/g, ' ')), mcp[1] === 'desktop' || mcp[1]!.startsWith('computer') ? GLYPHS.click : GLYPHS.tool]
  return OLD_LABELS[name] ?? [name, GLYPHS.tool]
}
