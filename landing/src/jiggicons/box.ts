// Box (box) — Jiggicons, https://jiggicons.com
// Part of the paid Jiggicons set: licensed to the key holder, not for redistribution.
import type { JiggiconData } from 'jiggicons'
const box: JiggiconData = {
  v: 1,
  id: 'box',
  name: 'Box',
  category: 'Home & objects',
  svg: {
    outline: {
      markup:
        '<g fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"><g data-rig-layer="0" style="transform-box:view-box;transform-origin:50% 88.54%"><path d="M2.75 9.66A1 1 0 0 1 3.04 8.96L7.81 4.19A1.5 1.5 0 0 1 8.87 3.75L19.5 3.75A1.75 1.75 0 0 1 21.25 5.5L21.25 15.13A1.5 1.5 0 0 1 20.81 16.19L16.04 20.96A1 1 0 0 1 15.34 21.25L5 21.25A2.25 2.25 0 0 1 2.75 19Z"/></g><g data-rig-layer="0" style="transform-box:view-box;transform-origin:50% 88.54%"><path d="M15.75 9.25L20.5 4.5"/></g><g data-rig-layer="0" style="transform-box:view-box;transform-origin:50% 88.54%"><path d="M9.25 9.25L14.75 3.75"/></g><g data-rig-layer="0" style="transform-box:view-box;transform-origin:50% 88.54%"><path d="M3.75 9.25L15 9.25A0.75 0.75 0 0 1 15.75 10L15.75 20.25A1 1 0 0 1 14.75 21.25L5 21.25A2.25 2.25 0 0 1 2.75 19L2.75 10.25A1 1 0 0 1 3.75 9.25Z"/></g><g data-rig-layer="0" style="transform-box:view-box;transform-origin:50% 88.54%"><path d="M9.25 9.75L9.25 13.25"/></g></g>',
      mass: [[11.18, 13.14, 565.4]],
    },
  },
  motion: {
    ms: 1150,
    sound: [
      { m: 'cardboard', t: 0.29, v: 1, p: 0.95 },
      { m: 'cardboard', t: 0.42, v: 0.25, p: 1.2 },
    ],
    outline: [
      [
        -1,
        12,
        21.25,
        {
          y: { push: [[-2.2, 0.02, 0.3]], spring: [6.2, 0.6] },
          r: {
            push: [
              [-3, 0.02, 0.2],
              [2.2, 0.24, 0.38],
            ],
            spring: [5.5, 0.4],
          },
          sq: {
            push: [
              [-0.05, 0.02, 0.18],
              [0.12, 0.25, 0.36],
            ],
            spring: [6.8, 0.42],
          },
        },
      ],
    ],
    dir: [0, 1],
  },
}
export default box
