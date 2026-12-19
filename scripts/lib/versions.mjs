/** "v24.1.0", "10.27.0", "pnpm@10.27.0" → [24, 1, 0]. */
export const parseVersion = (text) => {
  const match = /(\d+)\.(\d+)(?:\.(\d+))?/.exec(String(text ?? ''))
  return match ? [Number(match[1]), Number(match[2]), Number(match[3] ?? 0)] : null
}

/** Whether version `a` is at least `b`. */
export const atLeast = (a, b) => {
  const [x, y] = [parseVersion(a), parseVersion(b)]
  if (!x || !y) return false
  for (let i = 0; i < 3; i++) if (x[i] !== y[i]) return x[i] > y[i]
  return true
}
