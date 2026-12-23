import { describe, expect, it } from 'vitest'
import { addressesFor, readAddresses, withAddress } from '../../mobile/src/lib/addresses'
import { changeTab, closeTab, newTabs, openTab, readIcon, readTabs, showTab, writeTabs } from '../../mobile/src/lib/browserTabs'
import { devtoolsUrl, readId, targetFor } from '../../mobile/src/lib/devtools'

describe('DevTools for the phone', () => {
  const targets = [
    { id: 'web', connectedAt: 2 },
    { id: 'phone', connectedAt: 1 },
  ]
  it("picks the phone's own page, not a newer one open on web", () => {
    expect(targetFor(targets, 'phone')?.id).toBe('phone')
    expect(targetFor(targets, 'gone')).toBeNull()
    expect(targetFor(targets, undefined)).toBeNull()
    expect(targetFor(targets, null)?.id).toBe('web')
  })
  it('reads only its own message from a page', () => {
    expect(readId('{"source":"lunal-page","id":"aB3"}')).toBe('aB3')
    expect(readId('{"source":"lunal-page","id":"a/../b"}')).toBeNull()
    expect(readId('{"id":"aB3"}')).toBeUndefined()
    expect(readId('null')).toBeUndefined()
    expect(readId('hello')).toBeUndefined()
  })
  it('connects over the same security as the API', () => {
    const at = (api: string) => new URL(devtoolsUrl(api, { token: 't', uiVersion: 'v' }, targets[1]!, 'c'))
    expect(at('http://192.168.1.5:4000/api').pathname).toBe('/api/devtools/ui/v/chii_app.html')
    expect(at('http://192.168.1.5:4000/api').searchParams.get('ws')).toBe('192.168.1.5:4000/api/devtools/t/client/c?target=phone')
    expect(at('https://api.example.com/api').searchParams.get('wss')).toBe('api.example.com/api/devtools/t/client/c?target=phone')
  })
})

describe("the Browser's addresses", () => {
  it('keeps the newest first, once each', () => {
    expect(withAddress(['a', 'b'], 'b')).toEqual(['b', 'a'])
    expect(withAddress(['1', '2', '3', '4', '5', '6'], '7')).toHaveLength(6)
    expect(readAddresses('')).toEqual([])
    expect(readAddresses('{"a":1}')).toEqual([])
  })
  it('offers what has the typed text in it, and a port once', () => {
    expect(addressesFor(['localhost:3000'], '').usual).not.toContain('localhost:3000')
    expect(addressesFor(['localhost:3000/docs'], '517')).toEqual({ recent: [], usual: ['localhost:5173'] })
  })
})

describe("the Browser's tabs", () => {
  const two = openTab(newTabs('a', 'localhost:3000'), 'localhost:5173', 'b')
  it('opens a link beside the others, or goes to the tab that has it', () => {
    expect(two.used).toEqual(['b', 'a'])
    expect(openTab(two, 'localhost:3000', 'c')).toEqual({ tabs: two.tabs, used: ['a', 'b'] })
    const blank = openTab(two, '', 'c')
    expect(openTab(blank, '', 'd')).toBe(blank)
  })
  it('goes to the one used before when a tab closes, and is never without one', () => {
    expect(closeTab(two, 'b', 'n').used).toEqual(['a'])
    expect(closeTab(two, 'a', 'n').used).toEqual(['b'])
    expect(closeTab(newTabs('a', 'x'), 'a', 'n')).toEqual(newTabs('n'))
    expect(closeTab({ tabs: two.tabs, used: ['b'] }, 'b', 'n').used).toEqual(['a'])
  })
  it('keeps only the latest pages alive', () => {
    let state = newTabs('0', '0')
    for (let i = 1; i < 7; i++) state = openTab(state, `${i}`, `${i}`)
    expect(state.tabs).toHaveLength(7)
    expect(state.used).toEqual(['6', '5', '4', '3'])
    expect(showTab(state, '0').used).toEqual(['0', '6', '5', '4'])
  })
  it('is the same after a restart, on the same tab', () => {
    const named = changeTab(two, 'a', { title: 'Home' })
    expect(readTabs(writeTabs(named))).toEqual({ tabs: named.tabs, used: ['b'] })
    expect(changeTab(named, 'a', { title: 'Home' })).toBe(named)
    for (const saved of ['', 'null', '{}', '{"tabs":[]}', '{"tabs":[null,{"id":1}]}']) expect(readTabs(saved)).toBeNull()
  })
  it('takes only an image for an icon', () => {
    const say = (icon: unknown, source = 'lunal-icon') => JSON.stringify({ source, icon })
    expect(readIcon(say('data:image/png;base64,AAAA'))).toBe('data:image/png;base64,AAAA')
    expect(readIcon(say('https://example.com/a.png'))).toBeNull()
    expect(readIcon(say('data:image/png;base64,AAAA', 'other'))).toBeNull()
    expect(readIcon('null')).toBeNull()
  })
})
