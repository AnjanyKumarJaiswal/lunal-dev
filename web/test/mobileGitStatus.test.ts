import { expect, test } from 'vitest'
import { restaged } from '../../mobile/src/lib/gitStatus.ts'

test('a file shows as staged before git says so', () => {
  expect([' M', 'MM', 'AM', '??', ' D', 'MD', 'M '].map((code) => restaged(code, true))).toEqual(['M ', 'M ', 'A ', 'A ', 'D ', 'D ', 'M '])
})

test('and as not staged', () => {
  expect(['M ', 'MM', 'A ', 'AM', 'D ', ' M', '??'].map((code) => restaged(code, false))).toEqual([
    ' M',
    ' M',
    '??',
    '??',
    ' D',
    ' M',
    '??',
  ])
})

test('a conflict or a rename waits for git', () => {
  expect([restaged('UU', true), restaged('R ', false), restaged('AD', true)]).toEqual([null, null, null])
})
