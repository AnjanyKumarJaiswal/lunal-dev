'use client'
// Branch (branch) — Jiggicons, https://jiggicons.com
// Part of the paid Jiggicons set: licensed to the key holder, not for redistribution.
import { createJiggicon } from 'jiggicons-react'

export const Branch = createJiggicon({
  v: 1,
  id: 'branch',
  name: 'Branch',
  category: 'Technology',
  svg: {
    outline: {
      markup:
        '<g fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"><g data-rig-layer="0" style="transform-box:view-box;transform-origin:25% 91.67%"><path d="M6 7.75L6 16.25"/></g><g data-rig-layer="1" style="transform-box:view-box;transform-origin:25% 67.71%"><path d="M18 7.75L18 8.25A4 4 0 0 1 14 12.25L10 12.25A4 4 0 0 0 6 16.25"/></g><g data-rig-layer="0" style="transform-box:view-box;transform-origin:25% 91.67%"><path d="M3.5 5.25A2.5 2.5 0 0 1 8.5 5.25A2.5 2.5 0 0 1 3.5 5.25Z"/></g><g data-rig-layer="0" style="transform-box:view-box;transform-origin:25% 91.67%"><path d="M3.5 18.75A2.5 2.5 0 0 1 8.5 18.75A2.5 2.5 0 0 1 3.5 18.75Z"/></g><g data-rig-layer="1" style="transform-box:view-box;transform-origin:25% 67.71%"><path d="M15.5 5.25A2.5 2.5 0 0 1 18 2.75A2.5 2.5 0 0 1 20.5 5.25A2.5 2.5 0 0 1 18 7.75A2.5 2.5 0 0 1 15.5 5.25Z"/></g></g>',
      mass: [
        [6, 12, 80.87],
        [15.36, 8.35, 60.56],
      ],
    },
    solid: {
      markup:
        '<g data-rig-layer="0" style="transform-box:view-box;transform-origin:25% 91.67%"><path fill="currentColor" d="M6.75 7.75L6.75 16.25A0.75 0.75 0 0 1 5.25 16.25L5.25 7.75A0.75 0.75 0 0 1 6.75 7.75Z"/></g><g data-rig-layer="1" style="transform-box:view-box;transform-origin:25% 67.71%"><path fill="currentColor" d="M18.75 7.75L18.75 8.25A4.74 4.74 0 0 1 14 13L10 13A3.24 3.24 0 0 0 6.75 16.25A0.75 0.75 0 0 1 5.25 16.25A4.74 4.74 0 0 1 10 11.5L14 11.5A3.24 3.24 0 0 0 17.25 8.25L17.25 7.75A0.75 0.75 0 0 1 18.75 7.75Z"/></g><g data-rig-layer="0" style="transform-box:view-box;transform-origin:25% 91.67%"><path fill="currentColor" fill-rule="evenodd" d="M2.8 4.66A3.25 3.25 0 0 0 9.02 6.45A3.25 3.25 0 0 0 3.28 3.47A3.24 3.24 0 0 0 2.8 4.66Z"/></g><g data-rig-layer="0" style="transform-box:view-box;transform-origin:25% 91.67%"><path fill="currentColor" fill-rule="evenodd" d="M2.8 18.16A3.25 3.25 0 0 0 9.02 19.95A3.25 3.25 0 0 0 3.28 16.97A3.24 3.24 0 0 0 2.8 18.16Z"/></g><g data-rig-layer="1" style="transform-box:view-box;transform-origin:25% 67.71%"><path fill="currentColor" fill-rule="evenodd" d="M14.75 5.25L14.75 5.25A3.25 3.25 0 0 0 21.2 5.84A3.25 3.25 0 0 0 14.98 4.05A3.24 3.24 0 0 0 14.75 5.25Z"/></g>',
      mass: [
        [6, 12, 80.87],
        [15.36, 8.35, 60.56],
      ],
    },
  },
  motion: {
    ms: 1000,
    sound: [{ m: 'tick', t: 0.19, v: 0.85, p: 1.05 }],
    outline: [
      [-1, 6, 22, { sq: { push: [[0.05, 0.08, 0.2]], spring: [7.5, 0.42] } }],
      [
        -1,
        6,
        16.25,
        {
          r: {
            push: [
              [5, 0.02, 0.12],
              [-4, 0.11, 0.29],
            ],
            spring: [5.5, 0.38],
          },
          s: {
            push: [
              [-0.16, 0.02, 0.12],
              [0.12, 0.11, 0.27],
            ],
            spring: [7.2, 0.4],
          },
        },
      ],
    ],
  },
})
export default Branch
