/*
 * Light syntax coloring for reading code on the phone: comments, strings,
 * numbers and keywords, for the languages with the usual shapes. One pass a
 * line, so a long file is only colored where it's looked at.
 */
export type Tone = 'plain' | 'comment' | 'string' | 'number' | 'keyword'
export interface Piece {
  text: string
  tone: Tone
}

const words = (text: string) => new Set(text.split(' '))
const C_LIKE = words(
  'abstract as async await break case catch class const continue debugger declare default delete do else enum export extends false finally for from func function go if implements import in instanceof interface is keyof let match mut namespace new nil null of override package private protected public readonly return satisfies self static struct super switch this throw true try type typeof undefined use var void while yield fn impl pub trait where mod defer range chan map select final int string bool boolean float double char long byte unsigned include define using template',
)
const SCRIPTS = words(
  'and as assert async await break case class continue def del do done elif else end esac except export false False fi finally for from function global if import in is lambda local module nonlocal None not null or pass raise require rescue return self source then true True try unless until when while with yield',
)
const SQL = words(
  'add all alter and as asc by create default delete desc distinct drop exists foreign from group having in index inner insert into is join key left like limit not null offset on or order primary references right select set table union unique update values where',
)

interface Language {
  keywords: Set<string>
  /** Starts a comment to the end of the line. */
  line?: string
  block?: [string, string]
  /** Keywords in any case. */
  loose?: boolean
}
const JS: Language = { keywords: C_LIKE, line: '//', block: ['/*', '*/'] }
const HASH: Language = { keywords: SCRIPTS, line: '#' }
const LANGUAGES: Record<string, Language> = {
  ...Object.fromEntries(
    'js jsx ts tsx mjs cjs mts cts java kt swift go rs c h cc cpp hpp cs dart php scala proto zig'.split(' ').map((ext) => [ext, JS]),
  ),
  ...Object.fromEntries(
    'py rb sh bash zsh fish yml yaml toml ini env conf dockerfile makefile tf r ex exs pl'.split(' ').map((ext) => [ext, HASH]),
  ),
  json: { keywords: words('true false null') },
  jsonc: { ...JS, keywords: words('true false null') },
  css: { keywords: new Set(), block: ['/*', '*/'] },
  scss: { keywords: new Set(), line: '//', block: ['/*', '*/'] },
  prisma: JS,
  sql: { keywords: SQL, line: '--', block: ['/*', '*/'], loose: true },
  html: { keywords: new Set(), block: ['<!--', '-->'] },
  xml: { keywords: new Set(), block: ['<!--', '-->'] },
  vue: { keywords: C_LIKE, block: ['<!--', '-->'] },
  svg: { keywords: new Set(), block: ['<!--', '-->'] },
}

export const languageOf = (path: string): Language | null => {
  const name = path.slice(path.lastIndexOf('/') + 1).toLowerCase()
  return LANGUAGES[name.startsWith('.env') ? 'env' : name.slice(name.lastIndexOf('.') + 1)] ?? null
}

/** Whether each line starts inside a block comment. */
export const commentStarts = (all: string[], language: Language | null): Uint8Array => {
  const inside = new Uint8Array(all.length)
  if (!language?.block) return inside
  const [open, close] = language.block
  let on = false
  all.forEach((line, i) => {
    inside[i] = on ? 1 : 0
    let at = 0
    while (at >= 0) {
      const next = line.indexOf(on ? close : open, at)
      if (next < 0) break
      at = next + (on ? close : open).length
      on = !on
    }
  })
  return inside
}

const TOKEN = /"(?:\\.|[^"\\])*"?|'(?:\\.|[^'\\])*'?|`(?:\\.|[^`\\])*`?|\b\d[\w.]*|[A-Za-z_$][\w$]*/g

/** A line in pieces, each with its tone. */
export const pieces = (line: string, language: Language | null, inComment: boolean): Piece[] => {
  // A minified line would be thousands of pieces.
  if (!language || line.length > 600) return [{ text: line, tone: 'plain' }]
  const out: Piece[] = []
  const push = (text: string, tone: Tone) => {
    if (!text) return
    const last = out.at(-1)
    if (last?.tone === tone) last.text += text
    else out.push({ text, tone })
  }
  let at = 0
  let commented = inComment
  while (at < line.length) {
    if (commented) {
      const end = line.indexOf(language.block![1], at)
      if (end < 0) {
        push(line.slice(at), 'comment')
        break
      }
      push(line.slice(at, end + language.block![1].length), 'comment')
      at = end + language.block![1].length
      commented = false
      continue
    }
    TOKEN.lastIndex = at
    const token = TOKEN.exec(line)
    const until = token?.index ?? line.length
    const gap = line.slice(at, until)
    const lineComment = language.line ? gap.indexOf(language.line) : -1
    const block = language.block ? gap.indexOf(language.block[0]) : -1
    if (lineComment >= 0 && (block < 0 || lineComment < block)) {
      push(gap.slice(0, lineComment), 'plain')
      push(line.slice(at + lineComment), 'comment')
      break
    }
    if (block >= 0) {
      push(gap.slice(0, block), 'plain')
      push(language.block![0], 'comment')
      at += block + language.block![0].length
      commented = true
      continue
    }
    push(gap, 'plain')
    if (!token) break
    const word = token[0]
    const tone: Tone = /^["'`]/.test(word)
      ? 'string'
      : /^\d/.test(word)
        ? 'number'
        : language.keywords.has(language.loose ? word.toLowerCase() : word)
          ? 'keyword'
          : 'plain'
    push(word, tone)
    at = until + word.length
  }
  return out
}
