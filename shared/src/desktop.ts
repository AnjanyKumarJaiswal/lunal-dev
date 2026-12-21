/*
 * Input on a sandbox's desktop, as xdotool runs it: core for its API, the
 * daemon for the agent's desktop tools.
 */

/** The X display the desktop runs on. */
export const DESKTOP_DISPLAY = ':99'

export type DesktopAction =
  | { type: 'click'; x: number; y: number; button?: 'left' | 'middle' | 'right'; double?: boolean }
  | { type: 'move'; x: number; y: number }
  | { type: 'drag'; x: number; y: number; toX: number; toY: number }
  /** `dy` in wheel notches: down when positive. */
  | { type: 'scroll'; x: number; y: number; dy: number }
  | { type: 'type'; text: string }
  /** Keys pressed in order, separated by spaces: "ctrl+l", "Return", "ctrl+a BackSpace". */
  | { type: 'key'; keys: string }

const BUTTONS = { left: '1', middle: '2', right: '3' } as const

/** xdotool's arguments for one action. It keeps the pointer on screen, whatever its size. */
export const xdotoolArgs = (action: DesktopAction): string[] => {
  const at = (x: number, y: number) => ['mousemove', String(Math.round(Math.max(0, x))), String(Math.round(Math.max(0, y)))]
  switch (action.type) {
    case 'click':
      return [...at(action.x, action.y), 'click', ...(action.double ? ['--repeat', '2'] : []), BUTTONS[action.button ?? 'left']]
    case 'move':
      return at(action.x, action.y)
    case 'drag':
      return [...at(action.x, action.y), 'mousedown', '1', ...at(action.toX, action.toY), 'mouseup', '1']
    case 'scroll': {
      const clicks = Math.min(50, Math.max(1, Math.round(Math.abs(action.dy))))
      return [...at(action.x, action.y), 'click', '--repeat', String(clicks), action.dy < 0 ? '4' : '5']
    }
    case 'type':
      return ['type', '--delay', '8', '--', action.text]
    case 'key':
      return ['key', '--', ...action.keys.split(/\s+/).filter(Boolean)]
  }
}
