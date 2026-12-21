import { createSdkMcpServer, tool } from '@anthropic-ai/claude-agent-sdk'
import { z } from 'zod'
import { act, openPage, screenshot, screenSize, startDesktop, type Size } from '../desktop.ts'
import { listShells, readShell, typeInShell } from '../terminal.ts'

/*
 * Lunal's own tools for an agent, on top of its shell: the terminals the user
 * has open in this task (read them, type in them), and the desktop the user
 * watches in the Desktop view. They run here, in the daemon, as in-process MCP
 * servers named "terminal" and "desktop". Claude Code has them so far.
 */

type Json = Record<string, unknown>
type Result = { content: ({ type: 'text'; text: string } | { type: 'image'; data: string; mimeType: string })[]; isError?: boolean }

const text = (value: string): Result => ({ content: [{ type: 'text', text: value }] })
const failed = (value: string): Result => ({ ...text(value), isError: true })

/** A handler whose errors reach the agent as the tool's answer. */
const safely =
  <A>(run: (args: A) => Promise<Result>) =>
  async (args: A): Promise<Result> => {
    try {
      return await run(args)
    } catch (error) {
      return failed(error instanceof Error ? error.message : String(error))
    }
  }

// ---- Terminals ----

/** Terminal ids are shown short: enough to tell a task's few apart. */
const SHORT = 8
const READ_LINES = 100
const ANSWER_LINES = 40

const KEYS = {
  enter: '\r',
  tab: '\t',
  escape: '\x1b',
  backspace: '\x7f',
  up: '\x1b[A',
  down: '\x1b[B',
  right: '\x1b[C',
  left: '\x1b[D',
  'ctrl+c': '\x03',
  'ctrl+d': '\x04',
  'ctrl+l': '\x0c',
  'ctrl+r': '\x12',
  'ctrl+z': '\x1a',
} as const
type Key = keyof typeof KEYS

/** The terminal meant: by its id (or the start of it), or the only one there is. */
const findShell = (id: string | undefined) => {
  const shells = listShells()
  if (!shells.length) throw new Error('The user has no terminal open in this task. Run commands with your own shell.')
  if (!id) {
    if (shells.length === 1) return shells[0]!
    throw new Error(`There are ${shells.length} terminals open: say which. ${shells.map((shell) => shell.id.slice(0, SHORT)).join(', ')}`)
  }
  const found = shells.filter((shell) => shell.id.startsWith(id))
  if (found.length !== 1) throw new Error(`No terminal "${id}". List them again: the user may have closed it.`)
  return found[0]!
}

const describeShell = (shell: ReturnType<typeof listShells>[number]) =>
  `${shell.id.slice(0, SHORT)}  ${shell.cwd ?? '?'}  ${shell.command ? `running: ${shell.command}` : 'at the prompt'}${shell.kind === 'start' ? '  (the environment’s start script)' : ''}`

/** What a terminal shows after typing in it. */
const answer = async (id: string) => text((await readShell(id, ANSWER_LINES)) || '(nothing on screen)')

/** Typed text without control characters, which have their own tool: what the user is asked to allow is all there is. */
const typeable = (value: string) => value.replace(/\r\n?/g, '\n').replace(/[\x00-\x08\x0b-\x1f\x7f]/g, '')

const terminalId = z.string().optional().describe('The terminal’s id from `list`. Optional when only one is open.')

const terminalTools = () => [
  tool(
    'list',
    'Lists the terminals the user has open in this task: each one’s id, folder, and the command it is running.',
    {},
    safely(async () => {
      const shells = listShells()
      return text(shells.length ? shells.map(describeShell).join('\n') : 'The user has no terminal open in this task.')
    }),
    { annotations: { readOnlyHint: true } },
  ),
  tool(
    'read',
    'Reads what a terminal the user has open shows, as plain text: a dev server’s logs, a build’s errors, a command’s output.',
    { id: terminalId, lines: z.number().int().min(1).max(2000).optional().describe(`How many of the last lines. ${READ_LINES} by default.`) },
    safely(async ({ id, lines }) => text((await readShell(findShell(id).id, lines ?? READ_LINES)) || '(nothing on screen)')),
    { annotations: { readOnlyHint: true } },
  ),
  tool(
    'type',
    'Types text into a terminal the user has open, then presses Enter unless `enter` is false, and returns what the terminal shows. If a program is running there, it gets the text (single keys such as Metro’s "r" need `enter: false`).',
    { id: terminalId, text: z.string().min(1).max(20_000), enter: z.boolean().optional().describe('Press Enter after the text. True by default.') },
    safely(async ({ id, text: typed, enter }) => {
      const shell = findShell(id)
      await typeInShell(shell.id, `${typeable(typed).replace(/\n/g, '\r')}${enter === false ? '' : '\r'}`)
      return answer(shell.id)
    }),
  ),
  tool(
    'press_key',
    'Presses one key in a terminal the user has open, such as ctrl+c to stop what is running, and returns what the terminal shows.',
    { id: terminalId, key: z.enum(Object.keys(KEYS) as [Key, ...Key[]]) },
    safely(async ({ id, key }) => {
      const shell = findShell(id)
      await typeInShell(shell.id, KEYS[key])
      return answer(shell.id)
    }),
  ),
]

const TERMINAL_INSTRUCTIONS = [
  'The terminals the user has open in this task, in the same sandbox you work in. Use them to read what the user is running (a dev server’s logs, say) and to act in it when that is what is needed.',
  'For your own commands, use your own shell instead: the user is working in these.',
].join(' ')

// ---- Desktop ----

/** What the screen needs after input before a picture shows its effect. */
const SETTLE_MS = 700
/** A browser window takes longer to come up. */
const OPEN_MS = 3_000

const point = { x: z.number().min(0), y: z.number().min(0) }

const desktopTools = () => {
  /** The last screenshot the agent saw: its clicks are in that picture's pixels. */
  let seen: { screen: Size; shown: Size } | null = null

  const look = async (): Promise<Result> => {
    const { base64, screen, shown } = await screenshot()
    seen = { screen, shown }
    return {
      content: [
        { type: 'image', data: base64, mimeType: 'image/jpeg' },
        { type: 'text', text: `The screen, ${shown.width}x${shown.height}.` },
      ],
    }
  }
  const lookAfter = async (ms: number) => {
    await Bun.sleep(ms)
    return look()
  }
  /** A point in the last screenshot, in the screen's own pixels. */
  const onScreen = async (x: number, y: number) => {
    if (!seen) throw new Error('Take a screenshot first: positions are in its pixels.')
    const { screen, shown } = seen
    // The user's viewer resizes the screen to its panel: what was seen may have moved.
    const now = await screenSize()
    if (now.width !== screen.width || now.height !== screen.height) throw new Error('The screen changed size since your last screenshot. Take another one.')
    if (x >= shown.width || y >= shown.height) throw new Error(`(${x}, ${y}) is outside the screenshot, which is ${shown.width}x${shown.height}.`)
    return { x: (x * screen.width) / shown.width, y: (y * screen.height) / shown.height }
  }

  return [
    tool(
      'start',
      'Turns the desktop on (it does nothing if it is on) and returns a screenshot. The first time can take a minute or more, where it has to be installed.',
      {},
      safely(async () => {
        await startDesktop()
        return look()
      }),
    ),
    tool('screenshot', 'Takes a screenshot of the desktop. Positions for the other tools are in its pixels.', {}, safely(look), { annotations: { readOnlyHint: true } }),
    tool(
      'open_url',
      'Opens a page in the desktop’s browser (Chromium) and returns a screenshot. A server you run in this sandbox is at http://localhost:<port>.',
      { url: z.string().regex(/^https?:\/\//i, 'Must start with http:// or https://').max(4000) },
      safely(async ({ url }) => {
        await openPage(url)
        return lookAfter(OPEN_MS)
      }),
    ),
    tool(
      'click',
      'Clicks at a point on the desktop and returns a screenshot.',
      { ...point, button: z.enum(['left', 'middle', 'right']).optional(), double: z.boolean().optional() },
      safely(async ({ x, y, button, double }) => {
        await act({ type: 'click', ...(await onScreen(x, y)), button, double })
        return lookAfter(SETTLE_MS)
      }),
    ),
    tool(
      'drag',
      'Drags from one point to another on the desktop and returns a screenshot.',
      { ...point, to_x: z.number().min(0), to_y: z.number().min(0) },
      safely(async ({ x, y, to_x, to_y }) => {
        const [from, to] = [await onScreen(x, y), await onScreen(to_x, to_y)]
        await act({ type: 'drag', ...from, toX: to.x, toY: to.y })
        return lookAfter(SETTLE_MS)
      }),
    ),
    tool(
      'scroll',
      'Scrolls at a point on the desktop and returns a screenshot.',
      { ...point, notches: z.number().int().min(-50).max(50).describe('Mouse wheel notches: down when positive, up when negative. 5 is about half a page.') },
      safely(async ({ x, y, notches }) => {
        if (notches) await act({ type: 'scroll', ...(await onScreen(x, y)), dy: notches })
        return lookAfter(SETTLE_MS)
      }),
    ),
    tool(
      'type',
      'Types text on the desktop, wherever the focus is, and returns a screenshot.',
      { text: z.string().min(1).max(5000) },
      safely(async ({ text: typed }) => {
        await act({ type: 'type', text: typeable(typed) })
        return lookAfter(SETTLE_MS)
      }),
    ),
    tool(
      'press_key',
      'Presses keys on the desktop, in order, and returns a screenshot: "Return", "ctrl+l", "ctrl+a BackSpace", "Page_Down" (X11 key names).',
      { keys: z.string().regex(/^[A-Za-z0-9_+]+( [A-Za-z0-9_+]+)*$/, 'X11 key names, separated by single spaces').max(200) },
      safely(async ({ keys }) => {
        await act({ type: 'key', keys })
        return lookAfter(SETTLE_MS)
      }),
    ),
  ]
}

const DESKTOP_INSTRUCTIONS = [
  'A Linux desktop with a browser in this sandbox, which the user can watch live in Lunal’s Desktop view. Use it to see and try what you build: start it, open the page, look, click through it.',
  'You share its one mouse and keyboard with the user, so look again if something isn’t where you left it.',
].join(' ')

/** The servers for one conversation (an MCP server takes a single client). The desktop is Linux only. */
export const lunalServers = () => ({
  terminal: createSdkMcpServer({ name: 'terminal', instructions: TERMINAL_INSTRUCTIONS, tools: terminalTools(), alwaysLoad: true }),
  ...(process.platform === 'linux' && {
    desktop: createSdkMcpServer({ name: 'desktop', instructions: DESKTOP_INSTRUCTIONS, tools: desktopTools(), alwaysLoad: true }),
  }),
})

/** The ones that only look: they never ask. */
export const READ_ONLY_TOOLS = ['mcp__terminal__list', 'mcp__terminal__read', 'mcp__desktop__screenshot']

/** What a permission request shows for one of these, or null for any other tool. */
export const describeLunalTool = (name: string, input: Json): string | null => {
  const at = `(${Number(input.x)}, ${Number(input.y)})`
  const inTerminal = typeof input.id === 'string' ? `terminal ${input.id.slice(0, SHORT)}` : 'your terminal'
  switch (name) {
    case 'mcp__terminal__type':
      return `Type in ${inTerminal}${input.enter === false ? ' (without Enter)' : ''}:\n${typeable(String(input.text ?? ''))}`
    case 'mcp__terminal__press_key':
      return `Press ${String(input.key)} in ${inTerminal}`
    case 'mcp__desktop__start':
      return 'Start the desktop'
    case 'mcp__desktop__open_url':
      return `Open in the desktop’s browser:\n${String(input.url)}`
    case 'mcp__desktop__click':
      return `${input.double ? 'Double-click' : 'Click'} on the desktop at ${at}`
    case 'mcp__desktop__drag':
      return `Drag on the desktop from ${at} to (${Number(input.to_x)}, ${Number(input.to_y)})`
    case 'mcp__desktop__scroll':
      return `Scroll on the desktop at ${at}`
    case 'mcp__desktop__type':
      return `Type on the desktop:\n${typeable(String(input.text ?? ''))}`
    case 'mcp__desktop__press_key':
      return `Press ${String(input.keys)} on the desktop`
    default:
      return null
  }
}
