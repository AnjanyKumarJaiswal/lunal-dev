// Icons for the feature scenes: the app's own icons (Jiggicons), on a 24×24 box.
import { jigg } from '../../lib/jigg'

export const glyphs = {
  chat: jigg('chatEmpty'),
  code: jigg('code'),
  globe: jigg('globe'),
  desktop: jigg('desktop'),
  terminal: jigg('terminal'),
  branch: jigg('branch'),
  cube: jigg('cube'),
  plus: jigg('add'),
  send: jigg('arrowUp'),
  down: jigg('chevronDown'),
  check: jigg('checkmark'),
  reload: jigg('arrowClockwise'),
  left: jigg('chevronLeft'),
  right: jigg('chevronRight'),
  file: jigg('document'),
  eyeOff: jigg('eyeOff'),
  history: jigg('history'),
  minus: jigg('subtract'),
  folder: jigg('folder'),
  lock: jigg('lock'),
  search: jigg('search'),
  people: jigg('people'),
}
export type GlyphName = keyof typeof glyphs
