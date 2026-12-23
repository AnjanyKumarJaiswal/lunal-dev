'use client'
// Rename (rename) — Jiggicons, https://jiggicons.com
// Part of the paid Jiggicons set: licensed to the key holder, not for redistribution.
import { createJiggicon } from 'jiggicons-react'

export const Rename = createJiggicon({
  v: 1,
  id: 'rename',
  name: 'Rename',
  category: 'Interface',
  svg: {
    outline: {
      markup:
        '<g fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"><g data-rig-layer="3" style="transform-box:view-box;transform-origin:8.33% 50%"><path d="M12.25 6.5L5.5 6.5A2.75 2.75 0 0 0 2.75 9.25L2.75 14.75A2.75 2.75 0 0 0 5.5 17.5L12.25 17.5"/></g><g data-rig-layer="2" style="transform-box:view-box;transform-origin:81.25% 50%"><path d="M17.75 6.5L18.5 6.5A2.75 2.75 0 0 1 21.25 9.25L21.25 14.75A2.75 2.75 0 0 1 18.5 17.5L17.75 17.5"/></g><g data-rig-layer="1" style="transform-box:view-box;transform-origin:62.5% 50%"><path d="M15 3.25L15 20.75M13 3.25L17 3.25M13 20.75L17 20.75"/></g></g>',
      mass: [
        [12, 12, 0],
        [15, 12, 39.52],
        [20.21, 12, 25.22],
        [6.31, 12, 43.22],
        [12, 12, 0],
      ],
    },
    solid: {
      markup:
        '<g data-rig-layer="3" style="transform-box:view-box;transform-origin:8.33% 50%"><path fill="currentColor" fill-rule="evenodd" d="M11.5 5.75L5.5 5.75A3.49 3.49 0 0 0 2 9.25L2 14.75A3.49 3.49 0 0 0 5.5 18.25L11.5 18.25A1.49 1.49 0 0 0 13 16.75L13 7.25A1.49 1.49 0 0 0 11.5 5.75Z"/></g><g data-rig-layer="2" style="transform-box:view-box;transform-origin:81.25% 50%"><path fill="currentColor" fill-rule="evenodd" d="M18.5 5.75L19.5 5.75A2.49 2.49 0 0 1 22 8.25L22 15.75A2.49 2.49 0 0 1 19.5 18.25L18.5 18.25A1.49 1.49 0 0 1 17 16.75L17 7.25A1.49 1.49 0 0 1 18.5 5.75Z"/></g><g data-rig-layer="1" style="transform-box:view-box;transform-origin:62.5% 50%"><path fill="currentColor" fill-rule="evenodd" d="M13 2.5L17 2.5A0.75 0.75 0 0 1 17 4L15.75 4L15.75 20L17 20A0.75 0.75 0 0 1 17 21.5L13 21.5A0.75 0.75 0 0 1 13 20L14.25 20L14.25 4L13 4A0.75 0.75 0 0 1 13 2.5Z"/></g>',
      mass: [
        [12, 12, 0],
        [15, 12, 39.52],
        [19.45, 12, 58.85],
        [7.65, 12, 131.28],
        [12, 12, 0],
      ],
    },
  },
  motion: {
    ms: 1100,
    sound: [
      { m: 'tick', t: 0.08, v: 0.5, p: 1.1 },
      { m: 'tick', t: 0.2, v: 0.4, p: 1.15 },
      { m: 'tick', t: 0.32, v: 0.45, p: 1.08 },
    ],
    outline: [
      [-1, 12, 12, {}],
      [
        -1,
        15,
        12,
        {
          x: {
            hold: [
              [0.45, 0.06, 0.74, 0.04],
              [0.45, 0.18, 0.74, 0.04],
              [0.45, 0.3, 0.74, 0.04],
            ],
            spring: [12, 0.6],
          },
          o: {
            push: [
              [-0.85, 0.48, 0.58],
              [-0.85, 0.78, 0.88],
            ],
            spring: [14, 0.8],
          },
        },
      ],
      [-1, 19.5, 12, { x: { follow: [1, 'x'], spring: [9, 0.5] } }],
      [-1, 2, 12, { sq: { follow: [1, 'x'], gain: 0.05, spring: [9, 0.5] }, s: { follow: [1, 'x'], gain: 0.05, spring: [9, 0.5] } }],
      [-1, 2, 12, { sq: { follow: [1, 'x'], gain: 0.03, spring: [9, 0.5] }, s: { follow: [1, 'x'], gain: 0.03, spring: [9, 0.5] } }],
    ],
    dir: [1, 0],
  },
})
export default Rename
