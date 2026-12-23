'use client'
// Wrench (wrench) — Jiggicons, https://jiggicons.com
// Part of the paid Jiggicons set: licensed to the key holder, not for redistribution.
import { createJiggicon } from 'jiggicons-react'

export const Wrench = createJiggicon({
  v: 1,
  id: 'wrench',
  name: 'Wrench',
  category: 'Home & objects',
  svg: {
    outline: {
      markup:
        '<g fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"><g data-rig-layer="0" style="transform-box:view-box;transform-origin:72.08% 27.92%"><path d="M17.55 3.62L15.71 5.46A1 1 0 0 0 15.71 6.87L17.13 8.29A1 1 0 0 0 18.54 8.29L20.38 6.45A0.6 0.6 0 0 1 21.4 6.75A5.25 5.25 0 0 1 14.99 12.86A1.5 1.5 0 0 0 13.58 13.25L6.34 20.49A2 2 0 0 1 3.51 17.66L10.75 10.42A1.5 1.5 0 0 0 11.14 9.01A5.25 5.25 0 0 1 17.25 2.6A0.6 0.6 0 0 1 17.55 3.62Z"/></g></g>',
      mass: [[12.55, 11.45, 166.72]],
    },
    solid: {
      markup:
        '<g data-rig-layer="0" style="transform-box:view-box;transform-origin:72.08% 27.92%"><path fill="currentColor" fill-rule="evenodd" d="M18.08 4.15L18.08 4.15A1.35 1.35 0 0 0 17.39 1.87A5.99 5.99 0 0 0 10.42 9.19A0.74 0.74 0 0 1 10.22 9.89L2.98 17.13A2.74 2.74 0 0 0 2.98 21.02A2.74 2.74 0 0 0 6.87 21.02L14.11 13.78A0.74 0.74 0 0 1 14.81 13.58A5.99 5.99 0 0 0 22.13 6.61A1.35 1.35 0 0 0 19.85 5.92L18.01 7.76A0.25 0.25 0 0 1 17.66 7.76L16.24 6.34A0.25 0.25 0 0 1 16.24 5.99L18.08 4.15Z"/></g>',
      mass: [[12.55, 11.45, 166.72]],
    },
  },
  motion: {
    ms: 1150,
    sound: [
      { m: 'metal', t: 0.23, v: 1, p: 1 },
      { m: 'metal', t: 0.52, v: 0.45, p: 1.1 },
    ],
    outline: [
      [
        -1,
        17.3,
        6.7,
        {
          r: {
            push: [
              [-4, 0, 0.1],
              [11, 0.08, 0.28],
              [6, 0.38, 0.54],
            ],
            spring: [6, 0.55],
          },
        },
      ],
    ],
    dir: [1, 0],
  },
})
export default Wrench
