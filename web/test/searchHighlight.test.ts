import { describe, expect, test } from 'vitest'
import { wordRanges } from '../src/lib/searchHighlight.ts'

describe('wordRanges', () => {
  test('finds every occurrence, case aside', () => {
    expect(wordRanges('Foo foo FOO', ['foo'])).toEqual([
      [0, 3],
      [4, 7],
      [8, 11],
    ])
  })

  test('sorts and merges overlapping and touching ranges', () => {
    expect(wordRanges('abcdef', ['cd', 'abc', 'ef'])).toEqual([[0, 6]])
  })

  test('skips empty words and finds nothing in empty text', () => {
    expect(wordRanges('abc', [''])).toEqual([])
    expect(wordRanges('', ['a'])).toEqual([])
  })

  test('does not overlap matches of the same word', () => {
    expect(wordRanges('aaaa', ['aa'])).toEqual([[0, 4]])
    expect(wordRanges('aaa', ['aa'])).toEqual([[0, 2]])
  })
})
