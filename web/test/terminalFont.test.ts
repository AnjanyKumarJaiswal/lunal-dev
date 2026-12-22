import { expect, test, vi } from 'vitest'
import { redrawWithFont } from '../src/lib/terminalFont'

const terminal = () => ({ clearTextureAtlas: vi.fn() })
const settle = () => new Promise((resolve) => setTimeout(resolve))

test('letters are cleared once, in every open terminal, and never by one opened later', async () => {
  const [first, second, closed, later] = [terminal(), terminal(), terminal(), terminal()]
  await expect(Promise.resolve(redrawWithFont(first, () => Promise.reject(new Error('offline'))))).resolves.toBeTypeOf('function')
  await settle()
  expect(first.clearTextureAtlas).not.toHaveBeenCalled()

  let arrive = () => {}
  const load = vi.fn(() => new Promise<void>((resolve) => (arrive = resolve)))
  redrawWithFont(second, load)
  redrawWithFont(closed, load)()
  arrive()
  await settle()
  expect(load).toHaveBeenCalledTimes(1)
  expect(first.clearTextureAtlas).toHaveBeenCalledTimes(1)
  expect(second.clearTextureAtlas).toHaveBeenCalledTimes(1)
  expect(closed.clearTextureAtlas).not.toHaveBeenCalled()

  redrawWithFont(later, load)
  await settle()
  for (const each of [first, second]) expect(each.clearTextureAtlas).toHaveBeenCalledTimes(1)
  expect(later.clearTextureAtlas).not.toHaveBeenCalled()
})
