/**
 * How long each step of getting a message to the agent takes, logged once per
 * message as `[timing] <reply id> saved=12 sandbox=40 … first=1830` (ms since
 * the message arrived). Ids and step names only: nothing anyone wrote.
 */
const open = new Map<string, { start: number; marks: string[] }>()

export const timeStart = (id: string, start = Date.now()) => {
  open.set(id, { start, marks: [] })
  // Never left behind: a message that fails before its first output still logs.
  setTimeout(() => timeEnd(id, 'gave-up'), 5 * 60_000).unref?.()
}

export const timeMark = (id: string, step: string) => {
  const entry = open.get(id)
  if (entry) entry.marks.push(`${step}=${Date.now() - entry.start}`)
}

export const timeEnd = (id: string, step: string) => {
  const entry = open.get(id)
  if (!entry) return
  open.delete(id)
  console.log('[timing]', id, [...entry.marks, `${step}=${Date.now() - entry.start}`].join(' '))
}
