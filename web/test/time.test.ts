import { describe, expect, test } from 'vitest'
import { duration, shortAge } from '../src/lib/time.ts'

const now = Date.parse('2026-01-01T00:00:00Z')
const ago = (seconds: number) => new Date(now - seconds * 1000).toISOString()

describe('shortAge', () => {
  test.each([
    [0, 'now'],
    [59, 'now'],
    [60, '1m'],
    [3599, '59m'],
    [3600, '1h'],
    [86_399, '23h'],
    [86_400, '1d'],
    [604_799, '6d'],
    [604_800, '1w'],
    [-100, 'now'],
  ])('%is ago → %s', (seconds, label) => {
    expect(shortAge(ago(seconds), now)).toBe(label)
  })
})

describe('duration', () => {
  test.each([
    [0, '0s'],
    [-5, '0s'],
    [6_400, '6s'],
    [6_500, '7s'],
    [59_499, '59s'],
    [125_000, '2m 5s'],
    [3_780_000, '1h 3m'],
  ])('%ims → %s', (ms, label) => {
    expect(duration(ms)).toBe(label)
  })
})
