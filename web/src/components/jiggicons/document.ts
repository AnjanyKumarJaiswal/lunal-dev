'use client'
// Document (document) — Jiggicons, https://jiggicons.com
// Part of the paid Jiggicons set: licensed to the key holder, not for redistribution.
import { createJiggicon } from 'jiggicons-react'

export const Document = createJiggicon({
  v: 1,
  id: 'document',
  name: 'Document',
  category: 'Files & office',
  svg: {
    outline: {
      markup:
        '<g fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"><g data-rig-layer="0" style="transform-box:view-box;transform-origin:50% 89.58%"><path d="M5.25 5.25A2.5 2.5 0 0 1 7.75 2.75L13.34 2.75A1 1 0 0 1 14.04 3.04L18.46 7.46A1 1 0 0 1 18.75 8.16L18.75 18.75A2.5 2.5 0 0 1 16.25 21.25L7.75 21.25A2.5 2.5 0 0 1 5.25 18.75Z"/></g><g data-rig-layer="0" style="transform-box:view-box;transform-origin:50% 89.58%"><g data-rig-layer="1" style="transform-box:view-box;transform-origin:67.71% 21.88%"><path d="M13.75 2.75L13.75 6.25A1.5 1.5 0 0 0 15.25 7.75L18.75 7.75"/></g></g></g>',
      mass: [
        [11.75, 12.36, 278.27],
        [15.23, 6.27, 15.8],
      ],
    },
    solid: {
      markup:
        '<g data-rig-layer="0" style="transform-box:view-box;transform-origin:50% 89.58%"><path fill="currentColor" fill-rule="evenodd" d="M12.85 2Q12.83 2.02 12.8 2.04A2.14 2.14 0 0 0 12 3.72L12 7A2.48 2.48 0 0 0 14.5 9.5L17.78 9.5A2.14 2.14 0 0 0 19.46 8.7Q19.48 8.67 19.5 8.65L19.5 18.75A3.24 3.24 0 0 1 16.25 22L7.75 22A3.24 3.24 0 0 1 4.5 18.75L4.5 5.25A3.24 3.24 0 0 1 7.75 2L12.85 2Z"/></g><g data-rig-layer="0" style="transform-box:view-box;transform-origin:50% 89.58%"><g data-rig-layer="1" style="transform-box:view-box;transform-origin:67.71% 21.88%"><path fill="currentColor" fill-rule="evenodd" d="M18.6 6.54L14.96 2.9A1.15 1.15 0 0 0 13 3.72L13 7A1.49 1.49 0 0 0 14.5 8.5L17.78 8.5A1.15 1.15 0 0 0 18.6 6.54Z"/></g></g>',
      mass: [
        [11.75, 12.36, 278.27],
        [15.44, 6.06, 24.83],
      ],
    },
  },
  motion: {
    ms: 1100,
    sound: [{ m: 'paper', t: 0.29, v: 1, p: 0.95 }],
    outline: [
      [
        -1,
        12,
        21.5,
        {
          y: { push: [[-1.9, 0.02, 0.26]], spring: [6.4, 0.6] },
          r: {
            push: [
              [-2.6, 0.02, 0.16],
              [1.6, 0.17, 0.3],
            ],
            spring: [5.5, 0.4],
          },
          sq: {
            push: [
              [-0.05, 0.02, 0.16],
              [0.1, 0.21, 0.33],
            ],
            spring: [6.8, 0.42],
          },
        },
      ],
      [0, 16.25, 5.25, { s: { push: [[0.2, 0.22, 0.36]], spring: [7, 0.5] } }],
    ],
    dir: [0, 1],
  },
})
export default Document
