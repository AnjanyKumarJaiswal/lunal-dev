// Chevron right (chevron-right) — Jiggicons, https://jiggicons.com
// Part of the paid Jiggicons set: licensed to the key holder, not for redistribution.
import type { JiggiconData } from 'jiggicons'
const chevronRight: JiggiconData = {
  v: 1,
  id: 'chevron-right',
  name: 'Chevron right',
  category: 'Arrows & navigation',
  svg: {
    outline: {
      markup:
        '<g fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"><g data-rig-layer="0" style="transform-box:view-box;transform-origin:34.38% 50%"><path d="M8.25 4.5L15.33 11.58A0.6 0.6 0 0 1 15.33 12.42L8.25 19.5"/></g></g>',
      mass: [
        [11.76, 12, 33.2],
        [12, 12, 0],
      ],
    },
  },
  motion: {
    ms: 1000,
    sound: [
      { m: 'air', t: 0.11, v: 0.5, p: 1.2 },
      { m: 'tick', t: 0.4, v: 0.22, p: 1.25 },
    ],
    outline: [
      [
        -1,
        8.25,
        12,
        {
          x: {
            push: [
              [-0.8, 0, 0.1],
              [2, 0.08, 0.26],
              [0.7, 0.3, 0.42],
            ],
            spring: [7.4, 0.5],
          },
          sq: {
            push: [
              [-0.05, 0, 0.1],
              [0.09, 0.08, 0.22],
            ],
            spring: [7.5, 0.42],
          },
        },
      ],
      [-1, 7, 12, { x: { follow: [0, 'x'], gain: 0.55, spring: [5.2, 0.5] } }],
    ],
    dir: [1, 0],
  },
}
export default chevronRight
