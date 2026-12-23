import { parse } from 'dotenv'

/*
 * Small edits to a .env file that keep everything else as it is: comments,
 * blank lines, order.
 *
 * Reading goes through dotenv itself, which core loads its .env with, so a
 * value here is always the value core sees (the last assignment wins, quotes,
 * multi-line values and comments all as dotenv has them). Writing only ever
 * replaces one plain single-line assignment; anything it can't edit safely
 * (a name assigned twice, a multi-line value) throws instead of guessing.
 */

const escape = (name) => name.replace(/[.]/g, '\\.')
// dotenv takes `NAME=value` and `NAME: value` alike.
const assignment = (name) => new RegExp(`^[ \\t]*(?:export[ \\t]+)?${escape(name)}[ \\t]*[=:](.*)$`, 'gm')

/** The value of `name` as dotenv reads it, or undefined when it isn't set. */
export const getEnv = (text, name) => parse(text)[name]

/** Quoted when it has spaces, # or quotes: double quotes, or single when it has a double quote. */
const format = (value) => {
  if (/[\r\n]/.test(value)) throw new Error('A value on more than one line can’t be written here.')
  if (!/[\s#"'`]/.test(value) && value !== '') return value
  if (!value.includes('"')) return `"${value}"`
  if (!value.includes("'")) return `'${value}'`
  throw new Error('A value with both kinds of quote can’t be written here.')
}

/** An assignment whose quoted value doesn't close on its own line spans several lines. */
const isMultiline = (rest) => {
  const value = rest.trim()
  const quote = value[0]
  return (quote === '"' || quote === "'" || quote === '`') && value.indexOf(quote, 1) === -1
}

/**
 * `text` with `name` set to `value`: its assignment replaced, or a
 * commented-out `# NAME=` line replaced, or a new line added at the end.
 * Throws when the file assigns `name` more than once or over several lines,
 * or when dotenv wouldn't read the result back as `value`.
 */
export const setEnv = (text, name, value) => {
  const next = edit(text, name, value)
  if (getEnv(next, name) !== value) throw new Error(`Couldn’t set ${name} safely. Check its lines in the file and run this again.`)
  return next
}

const edit = (text, name, value) => {
  const entry = `${name}=${format(value)}`
  const matches = [...text.matchAll(assignment(name))]
  if (matches.length > 1) throw new Error(`${name} is set more than once. Keep one ${name}= line and run this again.`)
  if (matches.length === 1) {
    if (isMultiline(matches[0][1])) throw new Error(`${name} spans several lines. Edit it by hand.`)
    const { index } = matches[0]
    return text.slice(0, index) + entry + text.slice(index + matches[0][0].length)
  }
  const commented = new RegExp(`^[ \\t]*#[ \\t]*${escape(name)}[ \\t]*[=:].*$`, 'm').exec(text)
  if (commented) return text.slice(0, commented.index) + entry + text.slice(commented.index + commented[0].length)
  return `${text}${text === '' || text.endsWith('\n') ? '' : '\n'}${entry}\n`
}

/** Example values in the .env.example files, which mean "not filled in yet". */
export const isPlaceholder = (value) => !value || /^(sk|pk)_test_x+$/.test(value) || /^whsec_x+$/.test(value)

/**
 * A Clerk publishable key (safe in the browser) and a secret key (never in the
 * browser). The publishable check is core's own (core/src/config/env.ts): after
 * pk_test_ or pk_live_ comes base64 of the Clerk frontend host and a `$`.
 */
export const isPublishableKey = (value) =>
  /^pk_(test|live)_\S+$/.test(value ?? '') &&
  Buffer.from(value.split('_')[2] ?? '', 'base64')
    .toString()
    .endsWith('$')
export const isSecretKey = (value) => /^sk_(test|live)_\S+$/.test(value ?? '') && !isPlaceholder(value)

/** A URL with its password hidden, for printing. */
export const redact = (url) => {
  try {
    const parsed = new URL(url)
    if (parsed.password) parsed.password = '***'
    return parsed.toString()
  } catch {
    return '(not a URL)'
  }
}
