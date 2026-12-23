// History (history) — Jiggicons, https://jiggicons.com
// Part of the paid Jiggicons set: licensed to the key holder, not for redistribution.
import type { JiggiconData } from 'jiggicons'
const history: JiggiconData = {
  v: 1,
  id: 'history',
  name: 'History',
  category: 'Time & status',
  svg: {
    outline: {
      markup:
        '<g fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"><g data-rig-layer="0" style="transform-box:view-box;transform-origin:50% 50%"><path d="M4.14 8.16A8.75 8.75 0 0 1 17.15 4.92A8.75 8.75 0 0 1 18.08 18.29A8.75 8.75 0 0 1 4.75 16.89M3.24 5.56L3.97 7.69A0.5 0.5 0 0 0 4.61 8L6.74 7.27"/></g><g data-rig-layer="0" style="transform-box:view-box;transform-origin:50% 50%"><g data-rig-layer="1" style="transform-box:view-box;transform-origin:50% 50%"><path d="M12 7.27L12 11.75A0.45 0.45 0 0 0 12.21 12.13L15.15 14.02"/></g></g></g>',
      mass: [
        [12.68, 11.45, 77.27],
        [12.81, 11.07, 14.4],
      ],
    },
  },
  motion: {
    ms: 1200,
    sound: [
      { m: 'tick', t: 0.22, v: 0.35 },
      { m: 'tick', t: 0.4, v: 0.4 },
      { m: 'tick', t: 0.64, v: 0.85 },
    ],
    outline: [
      [
        -1,
        12,
        12,
        {
          r: {
            push: [
              [6, 0, 0.1],
              [-16, 0.08, 0.36],
            ],
            spring: [4, 0.42],
          },
        },
      ],
      [0, 12, 12, { r: { push: [[16, 0, 0.1]], turn: [[-360, 0.06, 0.6]], spring: [3.4, 0.6] } }],
    ],
    dir: [-1, 0],
  },
}
export default history
