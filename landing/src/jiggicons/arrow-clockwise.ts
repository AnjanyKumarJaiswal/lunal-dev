// Arrow clockwise (arrow-clockwise) — Jiggicons, https://jiggicons.com
// Part of the paid Jiggicons set: licensed to the key holder, not for redistribution.
import type { JiggiconData } from 'jiggicons'
const arrowClockwise: JiggiconData = {
  v: 1,
  id: 'arrow-clockwise',
  name: 'Arrow clockwise',
  category: 'Arrows & navigation',
  svg: {
    outline: {
      markup:
        '<g fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"><g data-rig-layer="0" style="transform-box:view-box;transform-origin:50% 51.04%"><path d="M20.25 12.25A8.25 8.25 0 0 1 9.87 20.23A8.25 8.25 0 0 1 4.85 8.14A8.25 8.25 0 0 1 17.83 6.42M14.58 6.42L17.23 6.42A0.6 0.6 0 0 0 17.83 5.82L17.83 3.17"/></g></g>',
      mass: [[11.73, 11.83, 78.07]],
    },
  },
  motion: {
    ms: 1200,
    sound: [
      { m: 'air', t: 0.18, v: 0.6 },
      { m: 'tick', t: 0.59, v: 0.45 },
    ],
    outline: [[-1, 12, 12.25, { r: { push: [[-14, 0, 0.1]], turn: [[360, 0.06, 0.56]], spring: [3.4, 0.6] } }]],
    dir: [1, 0],
  },
}
export default arrowClockwise
