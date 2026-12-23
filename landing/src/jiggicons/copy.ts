// Copy (copy) — Jiggicons, https://jiggicons.com
// Part of the paid Jiggicons set: licensed to the key holder, not for redistribution.
import type { JiggiconData } from 'jiggicons'
const copy: JiggiconData = {
  v: 1,
  id: 'copy',
  name: 'Copy',
  category: 'Interface',
  svg: {
    outline: {
      markup:
        '<g fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"><g data-rig-layer="0" style="transform-box:view-box;transform-origin:38.54% 71.88%"><path d="M15.04 4.25A2.5 2.5 0 0 0 12.75 2.75L5.75 2.75A2.5 2.5 0 0 0 3.25 5.25L3.25 14.75A2.5 2.5 0 0 0 5.75 17.25L6.25 17.25"/></g><g data-rig-layer="1" style="transform-box:view-box;transform-origin:61.46% 88.54%"><path d="M11.25 6.75L18.25 6.75A2.5 2.5 0 0 1 20.75 9.25L20.75 18.75A2.5 2.5 0 0 1 18.25 21.25L11.25 21.25A2.5 2.5 0 0 1 8.75 18.75L8.75 9.25A2.5 2.5 0 0 1 11.25 6.75Z"/></g></g>',
      mass: [
        [6.38, 7.73, 43.39],
        [14.75, 14, 206.93],
      ],
    },
  },
  motion: {
    ms: 1100,
    sound: [
      { m: 'paper', t: 0.06, v: 0.4, p: 1.05 },
      { m: 'paper', t: 0.42, v: 0.8 },
    ],
    outline: [
      [-1, 9.25, 17.25, { x: { push: [[0.4, 0.1, 0.3]], spring: [5.5, 0.4] }, r: { push: [[-2.5, 0.12, 0.32]], spring: [5, 0.38] } }],
      [
        -1,
        14.75,
        21.25,
        {
          x: {
            push: [
              [-0.4, 0, 0.1],
              [1.2, 0.08, 0.32],
            ],
            spring: [6.4, 0.45],
          },
          y: {
            push: [
              [0.4, 0, 0.1],
              [-1.2, 0.08, 0.32],
            ],
            spring: [6.4, 0.45],
          },
          r: {
            push: [
              [-2, 0, 0.1],
              [5, 0.08, 0.3],
            ],
            spring: [5.6, 0.4],
          },
        },
      ],
    ],
    dir: [1, -1],
  },
}
export default copy
