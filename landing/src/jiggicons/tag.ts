// Tag (tag) — Jiggicons, https://jiggicons.com
// Part of the paid Jiggicons set: licensed to the key holder, not for redistribution.
import type { JiggiconData } from 'jiggicons'
const tag: JiggiconData = {
  v: 1,
  id: 'tag',
  name: 'Tag',
  category: 'Interface',
  svg: {
    outline: {
      markup:
        '<g fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"><g data-rig-layer="0" style="transform-box:view-box;transform-origin:72.08% 27.92%"><path d="M19.16 3.34A1.5 1.5 0 0 1 20.66 4.84L20.66 10.49A1.5 1.5 0 0 1 20.22 11.56L11.82 19.95A2.5 2.5 0 0 1 8.29 19.95L4.05 15.71A2.5 2.5 0 0 1 4.05 12.18L12.44 3.78A1.5 1.5 0 0 1 13.51 3.34Z"/></g><g data-rig-layer="0" style="transform-box:view-box;transform-origin:72.08% 27.92%"><path d="M16.31 5.71A1.4 1.4 0 0 1 18.29 5.71A1.4 1.4 0 0 1 18.29 7.69A1.4 1.4 0 0 1 16.31 7.69A1.4 1.4 0 0 1 16.31 5.71Z"/></g></g>',
      mass: [
        [12.84, 11.16, 248.51],
        [12, 12, 0],
      ],
    },
  },
  motion: {
    ms: 1300,
    sound: [
      { m: 'cardboard', t: 0.08, v: 0.7, p: 1.15 },
      { m: 'paper', t: 0.3, v: 0.35 },
    ],
    outline: [
      [
        -1,
        17.3,
        6.7,
        {
          r: {
            push: [
              [-14, 0, 0.13],
              [6, 0.17, 0.3],
            ],
            spring: [3.4, 0.26],
          },
        },
      ],
      [-1, 17.3, 6.7, { r: { follow: [0, 'r'], gain: 1, spring: [2.6, 0.3] } }],
    ],
    dir: [-1, 0],
  },
}
export default tag
