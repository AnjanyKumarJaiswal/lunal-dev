'use client'
// Save (save) — Jiggicons, https://jiggicons.com
// Part of the paid Jiggicons set: licensed to the key holder, not for redistribution.
import { createJiggicon } from 'jiggicons-react'

export const Save = createJiggicon({
  v: 1,
  id: 'save',
  name: 'Save',
  category: 'Interface',
  svg: {
    outline: {
      markup:
        '<g fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"><g data-rig-layer="0" style="transform-box:view-box;transform-origin:50% 86.46%"><path d="M3.25 6A2.75 2.75 0 0 1 6 3.25L15.73 3.25A1.25 1.25 0 0 1 16.62 3.62L20.38 7.38A1.25 1.25 0 0 1 20.75 8.27L20.75 18A2.75 2.75 0 0 1 18 20.75L6 20.75A2.75 2.75 0 0 1 3.25 18Z"/></g><g data-rig-layer="0" style="transform-box:view-box;transform-origin:50% 86.46%"><g data-rig-layer="1" style="transform-box:view-box;transform-origin:46.88% 13.54%"><path d="M7.75 3.25L7.75 6.75A1.25 1.25 0 0 0 9 8L13.5 8A1.25 1.25 0 0 0 14.75 6.75L14.75 3.25"/></g></g><g data-rig-layer="0" style="transform-box:view-box;transform-origin:50% 86.46%"><path d="M6.75 20.75L6.75 14.5A1.25 1.25 0 0 1 8 13.25L16 13.25A1.25 1.25 0 0 1 17.25 14.5L17.25 20.75"/></g></g>',
      mass: [
        [11.8, 12.58, 379.14],
        [11.25, 6.29, 24.9],
      ],
    },
    solid: {
      markup:
        '<g data-rig-layer="0" style="transform-box:view-box;transform-origin:50% 86.46%"><path fill="currentColor" fill-rule="evenodd" d="M2.56 5.36Q2.5 5.68 2.5 6L2.5 18A3.49 3.49 0 0 0 6 21.5L18 21.5A3.49 3.49 0 0 0 21.5 18L21.5 8.27A1.98 1.98 0 0 0 20.91 6.85L17.15 3.09A1.98 1.98 0 0 0 15.73 2.5L6 2.5A3.49 3.49 0 0 0 2.56 5.36ZM13.5 4.25L9 4.25A1.74 1.74 0 0 0 7.25 6L7.25 6.75A1.74 1.74 0 0 0 9 8.5L13.5 8.5A1.74 1.74 0 0 0 15.25 6.75L15.25 6A1.74 1.74 0 0 0 13.5 4.25ZM8.25 12L15.75 12A1.99 1.99 0 0 1 17.75 14L17.75 16.75A1.99 1.99 0 0 1 15.75 18.75L8.25 18.75A1.99 1.99 0 0 1 6.25 16.75L6.25 14A1.99 1.99 0 0 1 8.25 12Z"/></g>',
      mass: [
        [11.78, 12.22, 340.74],
        [12, 12, 0],
      ],
    },
  },
  motion: {
    ms: 1100,
    sound: [
      { m: 'plastic', t: 0.3, v: 1, p: 0.95 },
      { m: 'metal', t: 0.66, v: 0.3, p: 1.3 },
    ],
    outline: [
      [
        -1,
        12,
        20.75,
        {
          y: { push: [[-2, 0.02, 0.26]], spring: [6.4, 0.6] },
          sq: {
            push: [
              [-0.04, 0.02, 0.16],
              [0.12, 0.22, 0.34],
            ],
            spring: [6.8, 0.42],
          },
        },
      ],
      [0, 11.25, 3.25, { x: { push: [[-1.5, 0.36, 0.6]], spring: [6.5, 0.5] } }],
    ],
    dir: [0, 1],
  },
})
export default Save
