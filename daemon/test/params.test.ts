import { describe, expect, test } from 'vitest'
import * as params from '../src/params.ts'
import { MethodError } from '../src/rpc.ts'

const invalid = (fn: () => unknown, message: string) => {
  expect(fn).toThrow(MethodError)
  expect(fn).toThrow(message)
  try {
    fn()
  } catch (error) {
    expect((error as MethodError).code).toBe('invalid_params')
  }
}

describe('params', () => {
  test('object accepts plain objects only', () => {
    expect(params.object({ a: 1 })).toEqual({ a: 1 })
    for (const value of [null, undefined, [], 'x', 1]) invalid(() => params.object(value), '"params" must be an object.')
  })

  test('string checks type and length', () => {
    expect(params.string({ k: 'v' }, 'k')).toBe('v')
    expect(params.string({ k: 'abc' }, 'k', 3)).toBe('abc')
    invalid(() => params.string({ k: 1 }, 'k'), '"k" must be a string of at most 4096 characters.')
    invalid(() => params.string({ k: 'abcd' }, 'k', 3), 'at most 3 characters')
    expect(params.optionalString({}, 'k')).toBeUndefined()
    invalid(() => params.optionalString({ k: null }, 'k'), '"k"')
  })

  test('int checks for a whole number in range', () => {
    expect(params.int({ n: 5 }, 'n', 1, 10)).toBe(5)
    expect(params.int({ n: 1 }, 'n', 1, 10)).toBe(1)
    expect(params.int({ n: 10 }, 'n', 1, 10)).toBe(10)
    for (const n of [0, 11, 1.5, '5', Number.NaN]) invalid(() => params.int({ n }, 'n', 1, 10), 'a whole number from 1 to 10')
  })

  test('path must be absolute', () => {
    expect(params.path({ path: '/workspace' })).toBe('/workspace')
    invalid(() => params.path({ path: 'relative' }), 'an absolute path')
    invalid(() => params.path({ dir: '../x' }, 'dir'), '"dir" must be an absolute path.')
  })

  test('env is an optional object of strings', () => {
    expect(params.env({})).toBeUndefined()
    expect(params.env({ env: { A: '1' } })).toEqual({ A: '1' })
    for (const env of [null, [], 'x', { A: 1 }]) invalid(() => params.env({ env }), 'an object of strings')
  })
})
