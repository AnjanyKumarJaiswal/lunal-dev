import { describe, expect, test } from 'vitest'
import { atLeast, parseVersion } from '../lib/versions.mjs'

describe('parseVersion', () => {
  test.each([
    ['v24.1.0', [24, 1, 0]],
    ['10.27.0', [10, 27, 0]],
    ['pnpm@10.27.0', [10, 27, 0]],
    ['1.4', [1, 4, 0]],
    ['nope', null],
    [undefined, null],
  ])('%j → %j', (text, version) => {
    expect(parseVersion(text)).toEqual(version)
  })
})

describe('atLeast', () => {
  test.each([
    ['v24.0.0', '24.0.0', true],
    ['v24.0.0', '22.12.0', true],
    ['v22.12.0', '22.12.0', true],
    ['v22.11.9', '22.12.0', false],
    ['v22.12.1', '22.12.0', true],
    ['v21.99.99', '22.0.0', false],
    ['garbage', '1.0.0', false],
  ])('%s ≥ %s is %s', (a, b, expected) => {
    expect(atLeast(a, b)).toBe(expected)
  })
})
