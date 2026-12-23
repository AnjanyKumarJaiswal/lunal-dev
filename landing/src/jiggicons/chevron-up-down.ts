// Chevron up down (chevron-up-down) — Jiggicons, https://jiggicons.com
// Part of the paid Jiggicons set: licensed to the key holder, not for redistribution.
import type { JiggiconData } from 'jiggicons'
const chevronUpDown: JiggiconData = {
  v: 1,
  id: 'chevron-up-down',
  name: 'Chevron up down',
  category: 'Arrows & navigation',
  svg: {
    outline: {
      markup:
        '<g fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"><g data-rig-layer="1" style="transform-box:view-box;transform-origin:50% 25%"><path d="M6.5 9.75L11.69 4.56A0.44 0.44 0 0 1 12.31 4.56L17.5 9.75"/></g><g data-rig-layer="3" style="transform-box:view-box;transform-origin:50% 75%"><path d="M17.5 14.25L12.31 19.44A0.44 0.44 0 0 1 11.69 19.44L6.5 14.25"/></g></g>',
      mass: [
        [12, 12, 0],
        [12, 7.23, 24.81],
        [12, 12, 0],
        [12, 16.77, 24.81],
        [12, 12, 0],
      ],
    },
  },
  motion: {
    ms: 1000,
    sound: [{ m: 'air', t: 0.12, v: 0.55, p: 1.12 }],
    outline: [
      [-1, 12, 12, {}],
      [
        -1,
        12,
        6,
        {
          y: {
            push: [
              [0.4, 0, 0.1],
              [-1.6, 0.08, 0.28],
            ],
            spring: [7.4, 0.52],
          },
        },
      ],
      [
        -1,
        12,
        6,
        {
          y: {
            push: [
              [0.3, 0, 0.08],
              [-1.5, 0.06, 0.26],
            ],
            spring: [7.8, 0.52],
          },
        },
      ],
      [
        -1,
        12,
        18,
        {
          y: {
            push: [
              [-0.4, 0, 0.1],
              [1.6, 0.08, 0.28],
            ],
            spring: [7.4, 0.52],
          },
        },
      ],
      [
        -1,
        12,
        18,
        {
          y: {
            push: [
              [-0.3, 0, 0.08],
              [1.5, 0.06, 0.26],
            ],
            spring: [7.8, 0.52],
          },
        },
      ],
    ],
  },
}
export default chevronUpDown
