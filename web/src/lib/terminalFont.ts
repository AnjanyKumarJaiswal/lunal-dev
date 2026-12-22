/*
 * Terminals drawn with WebGL share one picture of their letters (xterm's
 * texture atlas). Clearing it through one terminal redraws only that one: the
 * others go on reading letters from where they used to be, and show garbage.
 * So it's cleared once, when the web font is in, and through all of them.
 */

interface Drawn {
  clearTextureAtlas(): void
}

const open = new Set<Drawn>()
let font: 'waiting' | 'loading' | 'in' = 'waiting'

/**
 * Draws a terminal's letters again once the web font is in, if it opened
 * before that. Returns what to call when it closes.
 */
export const redrawWithFont = (terminal: Drawn, load: () => Promise<unknown>) => {
  open.add(terminal)
  if (font === 'waiting') {
    font = 'loading'
    load().then(
      () => {
        font = 'in'
        for (const each of open) each.clearTextureAtlas()
      },
      // Not loaded: the next terminal tries again.
      () => (font = 'waiting'),
    )
  }
  return () => void open.delete(terminal)
}
