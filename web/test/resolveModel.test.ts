import { describe, expect, test, vi } from 'vitest'

vi.mock('@/lib/api', () => ({ default: {} }))
const { resolveModel } = await import('../src/hooks/useProviders.ts')

const agent = {
  models: [
    { id: 'opus', label: 'Opus 5.6' },
    { id: 'claude-fable-5-2', aliases: ['fable'], label: 'Fable 5.2' },
  ],
} as never

describe('resolveModel', () => {
  test.each(['claude-fable-5-2', 'fable'])('finds a choice saved as %s', (id) => {
    expect(resolveModel(agent, id)).toBe('claude-fable-5-2')
  })

  test('an unset or unlisted choice gets the first model', () => {
    expect(resolveModel(agent, '')).toBe('opus')
    expect(resolveModel(agent, 'claude-gone')).toBe('opus')
  })
})
