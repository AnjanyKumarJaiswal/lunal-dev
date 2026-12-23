import { describe, expect, it } from 'vitest'
import { addressesFor, readAddresses, withAddress } from '../../mobile/src/lib/addresses'
import { devtoolsUrl, readId, targetFor } from '../../mobile/src/lib/devtools'

describe('DevTools for the phone', () => {
  const targets = [{ id: 'web', connectedAt: 2 }, { id: 'phone', connectedAt: 1 }]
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
