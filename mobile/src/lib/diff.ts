/*
 * Two versions of a file, compared line by line (Myers' algorithm, what git
 * uses), as the rows a diff shows: the changed lines with a few around them, and
 * how many were left out in between.
 */

export type DiffRow =
  | { kind: 'add' | 'del' | 'same'; text: string; before?: number; after?: number }
  /** Unchanged lines not shown: from `from` (in the new version), `count` of them. */
  | { kind: 'gap'; count: number; from: number }

type Op = { kind: 'add' | 'del' | 'same'; a: number; b: number }

/** Past this many changed lines the middle is shown as replaced whole: finding the shortest way would take too long on a phone. */
const MAX_EDITS = 1500

const middle = (a: string[], b: string[], offset: number): Op[] => {
  const n = a.length
  const m = b.length
  const replaced = (): Op[] => [
    ...a.map((_, i): Op => ({ kind: 'del', a: offset + i, b: offset })),
    ...b.map((_, i): Op => ({ kind: 'add', a: offset + n, b: offset + i })),
  ]
  if (!n || !m) return replaced()
  const max = Math.min(n + m, MAX_EDITS)
  const size = 2 * max + 2
  const v = new Int32Array(size + 1)
  const trace: Int32Array[] = []
  for (let d = 0; d <= max; d++) {
    trace.push(v.slice(max - d, max + d + 2))
    for (let k = -d; k <= d; k += 2) {
      let x = k === -d || (k !== d && v[max + k - 1]! < v[max + k + 1]!) ? v[max + k + 1]! : v[max + k - 1]! + 1
      let y = x - k
      while (x < n && y < m && a[x] === b[y]) {
        x++
        y++
      }
      v[max + k] = x
      if (x < n || y < m) continue
      // There: walk back the way it came.
      const ops: Op[] = []
      for (let step = d; step >= 0; step--) {
        const row = trace[step]!
        const at = (key: number) => row[key + step] ?? 0
        const key = x - y
        const from = step === 0 ? 0 : key === -step || (key !== step && at(key - 1) < at(key + 1)) ? key + 1 : key - 1
        const px = step === 0 ? 0 : at(from)
        const py = step === 0 ? 0 : px - from
        while (x > px && y > py) ops.push({ kind: 'same', a: offset + --x, b: offset + --y })
        if (step === 0) break
        if (x === px) ops.push({ kind: 'add', a: offset + x, b: offset + --y })
        else ops.push({ kind: 'del', a: offset + --x, b: offset + y })
      }
      return ops.reverse()
    }
  }
  return replaced()
}

/** A file's lines; its last line break isn't one more. */
export const linesOf = (text: string) => {
  const all = text.replace(/\r\n/g, '\n').split('\n')
  if (all.at(-1) === '') all.pop()
  return all
}

export const diffRows = (before: string, after: string, context = 3): { rows: DiffRow[]; added: number; removed: number } => {
  const a = linesOf(before)
  const b = linesOf(after)
  let start = 0
  while (start < a.length && start < b.length && a[start] === b[start]) start++
  let end = 0
  while (end < a.length - start && end < b.length - start && a[a.length - 1 - end] === b[b.length - 1 - end]) end++
  const ops: Op[] = [
    ...Array.from({ length: start }, (_, i): Op => ({ kind: 'same', a: i, b: i })),
    ...middle(a.slice(start, a.length - end), b.slice(start, b.length - end), start),
    ...Array.from({ length: end }, (_, i): Op => ({ kind: 'same', a: a.length - end + i, b: b.length - end + i })),
  ]

  // Which unchanged lines are near enough to a change to show.
  const near = new Uint8Array(ops.length)
  if (context === Infinity) near.fill(1)
  else
    ops.forEach((op, i) => {
      if (op.kind !== 'same') near.fill(1, Math.max(0, i - context), Math.min(ops.length, i + context + 1))
    })
  const rows: DiffRow[] = []
  let added = 0
  let removed = 0
  ops.forEach((op, i) => {
    if (op.kind === 'add') {
      added++
      rows.push({ kind: 'add', text: b[op.b]!, after: op.b + 1 })
    } else if (op.kind === 'del') {
      removed++
      rows.push({ kind: 'del', text: a[op.a]!, before: op.a + 1 })
    } else if (near[i]) rows.push({ kind: 'same', text: b[op.b]!, before: op.a + 1, after: op.b + 1 })
    else {
      const last = rows.at(-1)
      if (last?.kind === 'gap') last.count++
      else rows.push({ kind: 'gap', count: 1, from: op.b + 1 })
    }
  })
  return { rows, added, removed }
}
