'use client'
// Mail (mail) — Jiggicons, https://jiggicons.com
import { createJiggicon } from 'jiggicons-react'

export const Mail = createJiggicon({
  v: 1,
  id: 'mail',
  name: 'Mail',
  category: 'Communication',
  svg: {
    outline: {
      markup:
        '<g fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"><g data-rig-layer="0" style="transform-box:view-box;transform-origin:50% 81.25%"><path d="M5.75 5.25L18.25 5.25A3 3 0 0 1 21.25 8.25L21.25 15.75A3 3 0 0 1 18.25 18.75L5.75 18.75A3 3 0 0 1 2.75 15.75L2.75 8.25A3 3 0 0 1 5.75 5.25Z"/></g><g data-rig-layer="0" style="transform-box:view-box;transform-origin:50% 81.25%"><g data-rig-layer="1" style="transform-box:view-box;transform-origin:50% 21.88%"><path d="M6.25 9L11.43 12.6A1 1 0 0 0 12.57 12.6L17.75 9"/></g></g></g>',
      mass: [
        [12, 12, 287.93],
        [12, 10.82, 22.51],
      ],
    },
    solid: {
      markup:
        '<g data-rig-layer="0" style="transform-box:view-box;transform-origin:50% 81.25%"><path fill="currentColor" fill-rule="evenodd" d="M5.75 4.5L18.25 4.5A3.74 3.74 0 0 1 22 8.25L22 15.75A3.74 3.74 0 0 1 18.25 19.5L5.75 19.5A3.74 3.74 0 0 1 2 15.75L2 8.25A3.74 3.74 0 0 1 5.75 4.5ZM11.86 11.99L6.68 8.38A0.75 0.75 0 0 0 5.51 9.13A0.75 0.75 0 0 0 5.82 9.62L11 13.22A1.74 1.74 0 0 0 13 13.22L18.18 9.62A0.75 0.75 0 0 0 17.32 8.38L12.14 11.99A0.25 0.25 0 0 1 11.86 11.99Z"/></g>',
      mass: [
        [12, 12, 287.93],
        [12, 12, 0],
      ],
    },
  },
  motion: {
    ms: 1100,
    sound: [
      { m: 'paper', t: 0.3, v: 1 },
      { m: 'paper', t: 0.42, v: 0.3, p: 1.15 },
    ],
    outline: [
      [
        -1,
        12,
        19.5,
        {
          y: { push: [[-2, 0.02, 0.28]], spring: [6.2, 0.6] },
          r: {
            push: [
              [-4.5, 0.02, 0.18],
              [1.4, 0.15, 0.28],
            ],
            spring: [5.2, 0.45],
          },
          sq: {
            push: [
              [-0.04, 0.02, 0.16],
              [0.1, 0.25, 0.36],
            ],
            spring: [6.8, 0.42],
          },
        },
      ],
      [0, 12, 5.25, { s: { push: [[0.16, 0.27, 0.51]], spring: [6.5, 0.45] } }],
    ],
    dir: [0, 1],
  },
})
export default Mail
