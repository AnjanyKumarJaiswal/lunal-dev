// Grid (grid) — Jiggicons, https://jiggicons.com
// Part of the paid Jiggicons set: licensed to the key holder, not for redistribution.
import type { JiggiconData } from 'jiggicons'
const grid: JiggiconData = {
  v: 1,
  id: 'grid',
  name: 'Grid',
  category: 'Art & design',
  svg: {
    outline: {
      markup:
        '<g fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"><g data-rig-layer="1" style="transform-box:view-box;transform-origin:28.13% 28.13%"><path d="M5.25 3.25L8.25 3.25A2 2 0 0 1 10.25 5.25L10.25 8.25A2 2 0 0 1 8.25 10.25L5.25 10.25A2 2 0 0 1 3.25 8.25L3.25 5.25A2 2 0 0 1 5.25 3.25Z"/></g><g data-rig-layer="2" style="transform-box:view-box;transform-origin:71.88% 28.13%"><path d="M15.75 3.25L18.75 3.25A2 2 0 0 1 20.75 5.25L20.75 8.25A2 2 0 0 1 18.75 10.25L15.75 10.25A2 2 0 0 1 13.75 8.25L13.75 5.25A2 2 0 0 1 15.75 3.25Z"/></g><g data-rig-layer="3" style="transform-box:view-box;transform-origin:71.88% 71.88%"><path d="M15.75 13.75L18.75 13.75A2 2 0 0 1 20.75 15.75L20.75 18.75A2 2 0 0 1 18.75 20.75L15.75 20.75A2 2 0 0 1 13.75 18.75L13.75 15.75A2 2 0 0 1 15.75 13.75Z"/></g><g data-rig-layer="4" style="transform-box:view-box;transform-origin:28.13% 71.88%"><path d="M5.25 13.75L8.25 13.75A2 2 0 0 1 10.25 15.75L10.25 18.75A2 2 0 0 1 8.25 20.75L5.25 20.75A2 2 0 0 1 3.25 18.75L3.25 15.75A2 2 0 0 1 5.25 13.75Z"/></g></g>',
      mass: [
        [12, 12, 0],
        [6.75, 6.75, 65.76],
        [17.25, 6.75, 65.76],
        [17.25, 17.25, 65.76],
        [6.75, 17.25, 65.76],
      ],
    },
  },
  motion: {
    ms: 1000,
    sound: [
      { m: 'plastic', t: 0.1, v: 0.45, p: 1.15 },
      { m: 'plastic', t: 0.28, v: 0.8, p: 1.05 },
    ],
    outline: [
      [-1, 12, 12, {}],
      [
        -1,
        6.75,
        6.75,
        {
          s: {
            push: [
              [-0.14, 0.02, 0.1],
              [0.18, 0.08, 0.24],
            ],
            spring: [7, 0.42],
          },
        },
      ],
      [
        -1,
        17.25,
        6.75,
        {
          s: {
            push: [
              [-0.14, 0.08, 0.16],
              [0.18, 0.14, 0.3],
            ],
            spring: [7, 0.42],
          },
        },
      ],
      [
        -1,
        17.25,
        17.25,
        {
          s: {
            push: [
              [-0.14, 0.14, 0.22],
              [0.18, 0.2, 0.36],
            ],
            spring: [7, 0.42],
          },
        },
      ],
      [
        -1,
        6.75,
        17.25,
        {
          s: {
            push: [
              [-0.14, 0.2, 0.28],
              [0.18, 0.26, 0.42],
            ],
            spring: [7, 0.42],
          },
        },
      ],
    ],
  },
}
export default grid
