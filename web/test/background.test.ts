import { beforeEach, describe, expect, it, vi } from 'vitest'

const KEY = 'lunal.background'
let store: Record<string, string>

beforeEach(() => {
  store = {}
  vi.stubGlobal('localStorage', {
    getItem: (key: string) => store[key] ?? null,
    setItem: (key: string, value: string) => void (store[key] = value),
  })
})

/** The background after a page load, and the module to change it. */
const load = async () => {
  vi.resetModules()
  return import('../src/lib/background')
}

describe('the season background', () => {
  it('is shown to someone who never picked one', async () => {
    expect((await load()).getBackground().style).toBe('christmas')
  })

  it('replaces what was picked before the season, keeping the dot color and the saved choice', async () => {
    store[KEY] = JSON.stringify({ style: 'plain', color: '#0095FF' })
    expect((await load()).getBackground()).toEqual({ style: 'christmas', color: '#0095FF' })
    expect(JSON.parse(store[KEY]!).style).toBe('plain')
  })

  it('leaves what is picked during the season', async () => {
    store[KEY] = JSON.stringify({ style: 'image', color: '#0095FF' })
    ;(await load()).setBackground({ style: 'dots' })
    expect((await load()).getBackground()).toEqual({ style: 'dots', color: '#0095FF' })
  })
})
