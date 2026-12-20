import { describe, expect, test } from 'vitest'
import { parseDotenv } from '../src/lib/dotenv.ts'

const parse = (text: string) => Object.fromEntries(parseDotenv(text))

describe('parseDotenv', () => {
  test('reads plain lines, export, comments and blank lines', () => {
    expect(
      parse(`# a comment
A=1

export B = two
C=three # trailing comment
EMPTY=
dotted.name-x=ok`),
    ).toEqual({ A: '1', B: 'two', C: 'three', EMPTY: '', 'dotted.name-x': 'ok' })
  })

  test('unquotes values and keeps # inside quotes', () => {
    expect(parse(`S='a # b'\nD="c # d"\nT=\`e # f\``)).toEqual({ S: 'a # b', D: 'c # d', T: 'e # f' })
  })

  test('expands escapes in double quotes only', () => {
    expect(parse(`D="line1\\nline2 \\"q\\""\nS='raw\\n'`)).toEqual({ D: 'line1\nline2 "q"', S: 'raw\\n' })
  })

  test('lets double quotes span lines', () => {
    expect(parse('KEY="-----BEGIN-----\nabc\n-----END-----"\nNEXT=1')).toEqual({
      KEY: '-----BEGIN-----\nabc\n-----END-----',
      NEXT: '1',
    })
  })

  test('handles Windows line endings', () => {
    expect(parse('A=1\r\nB=2\r\n')).toEqual({ A: '1', B: '2' })
  })

  test('later lines win', () => {
    expect(parseDotenv('A=1\nA=2')).toEqual([['A', '2']])
  })

  test('ignores lines that are not assignments', () => {
    expect(parse('just text\n=novalue\nA=1')).toEqual({ A: '1' })
  })
})
