'use client'
// Gauge (gauge) — Jiggicons, https://jiggicons.com
// Part of the paid Jiggicons set: licensed to the key holder, not for redistribution.
import { createJiggicon } from 'jiggicons-react'

export const Gauge = createJiggicon({
  v: 1,
  id: 'gauge',
  name: 'Gauge',
  category: 'Interface',
  svg: {
    outline: {
      markup:
        '<g fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"><g data-rig-layer="0" style="transform-box:view-box;transform-origin:50% 82.92%"><path d="M4.69 19.07A9.25 9.25 0 0 1 18.26 6.59A9.25 9.25 0 0 1 19.31 19.07A2.25 2.25 0 0 1 17.53 19.94L6.47 19.94A2.25 2.25 0 0 1 4.69 19.07Z"/></g><g data-rig-layer="1" style="transform-box:view-box;transform-origin:50% 55.83%"><path d="M12 13.4L15.75 9.65"/><path d="M10.94 12.34A1.5 1.5 0 0 1 13.06 14.46A1.5 1.5 0 0 1 10.94 14.46A1.5 1.5 0 0 1 10.94 12.34Z" fill="currentColor" stroke="none"/></g></g>',
      mass: [
        [12, 12.65, 288.16],
        [13.26, 12.14, 13.74],
      ],
    },
    solid: {
      markup:
        '<g data-rig-layer="0" style="transform-box:view-box;transform-origin:50% 82.92%"><path fill="currentColor" fill-rule="evenodd" d="M4.1 19.53L4.1 19.53A2.99 2.99 0 0 0 6.47 20.69L17.53 20.69A2.99 2.99 0 0 0 19.9 19.53A9.99 9.99 0 0 0 15.76 4.13A9.99 9.99 0 0 0 2.04 12.56A9.98 9.98 0 0 0 4.1 19.53ZM6.72 17.19L17.28 17.19A6.5 6.5 0 0 0 6.84 9.45A6.49 6.49 0 0 0 6.72 17.19Z"/></g><g data-rig-layer="1" style="transform-box:view-box;transform-origin:50% 55.83%"><path fill="currentColor" fill-rule="evenodd" d="M5.25 13.4A6.75 6.75 0 0 1 18.64 12.17A6.75 6.75 0 0 1 5.72 15.88A6.74 6.74 0 0 1 5.25 13.4ZM13.06 14.46A1.5 1.5 0 0 0 13.45 13.01L16.28 10.18A0.75 0.75 0 0 0 15.22 9.12L12.39 11.95A1.5 1.5 0 0 0 10.94 14.46A1.5 1.5 0 0 0 13.06 14.46Z"/></g>',
      mass: [
        [12, 12.72, 175.5],
        [12, 13.4, 143.13],
      ],
    },
  },
  motion: {
    ms: 1300,
    sound: [
      { m: 'tick', t: 0.07, v: 0.35, p: 0.95 },
      { m: 'tick', t: 0.27, v: 1 },
    ],
    outline: [
      [
        -1,
        12,
        19.9,
        {
          x: {
            push: [
              [0.22, 0.27, 0.31],
              [-0.22, 0.3, 0.34],
              [0.15, 0.33, 0.37],
            ],
            spring: [14, 0.4],
          },
        },
      ],
      [
        -1,
        12,
        13.4,
        {
          r: {
            push: [
              [-40, 0, 0.12],
              [48, 0.1, 0.4],
            ],
            spring: [4.4, 0.32],
          },
        },
      ],
    ],
    dir: [1, 0],
  },
})
export default Gauge
