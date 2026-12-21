import { beforeAll, beforeEach, describe, expect, test, vi } from 'vitest'

const desktop = vi.hoisted(() => ({
  size: { width: 2560, height: 1600 },
  act: vi.fn(async () => {}),
  openPage: vi.fn(async () => {}),
  startDesktop: vi.fn(async () => {}),
}))
const terminal = vi.hoisted(() => ({
  shells: [] as { id: string; kind: string | null; cwd: string | null; command: string | null }[],
  typeInShell: vi.fn(async () => true),
  readShell: vi.fn(async (id: string, lines: number) => `${id} ${lines}`),
}))
vi.mock('../src/desktop.ts', () => ({
  act: desktop.act,
  openPage: desktop.openPage,
  startDesktop: desktop.startDesktop,
  screenSize: async () => desktop.size,
  screenshot: async () => ({ base64: 'AAAA', screen: desktop.size, shown: { width: 1280, height: 800 } }),
}))
vi.mock('../src/terminal.ts', () => ({ listShells: () => terminal.shells, readShell: terminal.readShell, typeInShell: terminal.typeInShell }))

const { describeLunalTool, lunalServers, READ_ONLY_TOOLS } = await import('../src/agents/lunal-tools.ts')

type Answer = { isError?: boolean; content: { type: string; text?: string }[] }
let servers: Record<string, { instance: { _registeredTools: Record<string, { handler: (args: unknown, extra: unknown) => Promise<Answer> }> } }>
const call = async (server: string, name: string, args: unknown = {}) => {
  const { isError, content } = await servers[server]!.instance._registeredTools[name]!.handler(args, {})
  return { failed: isError === true, text: content.map((part) => part.text ?? `[${part.type}]`).join(' ') }
}

beforeAll(() => {
  // The desktop's Bun.sleep, under Node.
  vi.stubGlobal('Bun', { sleep: async () => {} })
})
beforeEach(() => {
  vi.clearAllMocks()
  desktop.size = { width: 2560, height: 1600 }
  terminal.shells = []
  const platform = vi.spyOn(process, 'platform', 'get').mockReturnValue('linux')
  servers = lunalServers() as unknown as typeof servers
  platform.mockRestore()
})

const shell = (id: string, command: string | null = null) => ({ id, kind: null, cwd: '/work', command })

describe('terminal tools', () => {
  test('with none open, says to use its own shell', async () => {
    expect(await call('terminal', 'read')).toMatchObject({ failed: true, text: expect.stringContaining('no terminal open') })
  })

  test('the only one needs no id; of several, one must be named', async () => {
    terminal.shells = [shell('aaaaaaaa-1')]
    expect(await call('terminal', 'read')).toEqual({ failed: false, text: 'aaaaaaaa-1 100' })
    terminal.shells.push(shell('bbbbbbbb-2', 'pnpm dev'))
    expect(await call('terminal', 'read')).toMatchObject({ failed: true, text: expect.stringContaining('aaaaaaaa, bbbbbbbb') })
    expect(await call('terminal', 'read', { id: 'bbbbbbbb', lines: 5 })).toEqual({ failed: false, text: 'bbbbbbbb-2 5' })
    expect((await call('terminal', 'list')).text).toContain('bbbbbbbb  /work  running: pnpm dev')
  })

  test('types with Enter unless told not to, and never control characters', async () => {
    terminal.shells = [shell('aaaaaaaa-1')]
    await call('terminal', 'type', { text: 'ls\x1b[A\x03\necho' })
    expect(terminal.typeInShell).toHaveBeenLastCalledWith('aaaaaaaa-1', 'ls[A\recho\r')
    await call('terminal', 'type', { text: 'r', enter: false })
    expect(terminal.typeInShell).toHaveBeenLastCalledWith('aaaaaaaa-1', 'r')
    await call('terminal', 'press_key', { key: 'ctrl+c' })
    expect(terminal.typeInShell).toHaveBeenLastCalledWith('aaaaaaaa-1', '\x03')
  })
})

describe('desktop tools', () => {
  test('clicks land where the screenshot showed, on a screen twice its size', async () => {
    expect(await call('desktop', 'click', { x: 1, y: 1 })).toMatchObject({ failed: true })
    expect(await call('desktop', 'screenshot')).toEqual({ failed: false, text: '[image] The screen, 1280x800.' })
    await call('desktop', 'click', { x: 100, y: 50 })
    expect(desktop.act).toHaveBeenCalledWith({ type: 'click', x: 200, y: 100, button: undefined, double: undefined })
  })

  test('a screen resized since the screenshot isn’t clicked blindly', async () => {
    await call('desktop', 'screenshot')
    desktop.size = { width: 900, height: 700 }
    expect(await call('desktop', 'click', { x: 100, y: 50 })).toMatchObject({ failed: true, text: expect.stringContaining('changed size') })
    expect(desktop.act).not.toHaveBeenCalled()
  })

  test('are only on Linux', () => {
    const platform = vi.spyOn(process, 'platform', 'get').mockReturnValue('darwin')
    expect(Object.keys(lunalServers())).toEqual(['terminal'])
    platform.mockRestore()
  })
})

test('every tool that does something says what in a permission request; the rest never ask', () => {
  for (const [server, { instance }] of Object.entries(servers)) {
    for (const name of Object.keys(instance._registeredTools)) {
      const full = `mcp__${server}__${name}`
      if (!READ_ONLY_TOOLS.includes(full)) expect(describeLunalTool(full, {}), full).toBeTruthy()
    }
  }
  expect(describeLunalTool('mcp__terminal__type', { text: 'rm -rf x\x1b[2K' })).toBe('Type in your terminal:\nrm -rf x[2K')
  expect(describeLunalTool('Bash', {})).toBeNull()
})
