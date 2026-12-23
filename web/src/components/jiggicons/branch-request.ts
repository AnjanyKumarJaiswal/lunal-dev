'use client'
// Branch request (branch-request) — Jiggicons, https://jiggicons.com
// Part of the paid Jiggicons set: licensed to the key holder, not for redistribution.
import { createJiggicon } from 'jiggicons-react'

export const BranchRequest = createJiggicon({
  v: 1,
  id: 'branch-request',
  name: 'Branch request',
  category: 'Technology',
  svg: {
    outline: {
      markup:
        '<g fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"><g data-rig-layer="0" style="transform-box:view-box;transform-origin:25% 89.58%"><path d="M6 7.75L6 16.25"/></g><g data-rig-layer="0" style="transform-box:view-box;transform-origin:25% 89.58%"><path d="M3.5 5.25A2.5 2.5 0 0 1 8.5 5.25A2.5 2.5 0 0 1 3.5 5.25Z"/></g><g data-rig-layer="0" style="transform-box:view-box;transform-origin:25% 89.58%"><path d="M3.5 18.75A2.5 2.5 0 0 1 8.5 18.75A2.5 2.5 0 0 1 3.5 18.75Z"/></g><g data-rig-layer="1" style="transform-box:view-box;transform-origin:75% 89.58%"><path d="M18 16.25L18 8.25A3 3 0 0 0 15 5.25L11.75 5.25"/></g><g data-rig-layer="1" style="transform-box:view-box;transform-origin:75% 89.58%"><path d="M13.75 3.25L12.03 4.97A0.4 0.4 0 0 0 12.03 5.53L13.75 7.25"/></g><g data-rig-layer="1" style="transform-box:view-box;transform-origin:75% 89.58%"><path d="M15.5 18.75A2.5 2.5 0 0 1 18 16.25A2.5 2.5 0 0 1 20.5 18.75A2.5 2.5 0 0 1 18 21.25A2.5 2.5 0 0 1 15.5 18.75Z"/></g></g>',
      mass: [
        [6, 12, 80.87],
        [16.75, 13.23, 68.9],
      ],
    },
    solid: {
      markup:
        '<g data-rig-layer="0" style="transform-box:view-box;transform-origin:25% 89.58%"><path fill="currentColor" d="M6.75 7.75L6.75 16.25A0.75 0.75 0 0 1 5.25 16.25L5.25 7.75A0.75 0.75 0 0 1 6.75 7.75Z"/></g><g data-rig-layer="0" style="transform-box:view-box;transform-origin:25% 89.58%"><path fill="currentColor" fill-rule="evenodd" d="M2.8 4.66A3.25 3.25 0 0 0 9.02 6.45A3.25 3.25 0 0 0 3.28 3.47A3.24 3.24 0 0 0 2.8 4.66Z"/></g><g data-rig-layer="0" style="transform-box:view-box;transform-origin:25% 89.58%"><path fill="currentColor" fill-rule="evenodd" d="M2.8 18.16A3.25 3.25 0 0 0 9.02 19.95A3.25 3.25 0 0 0 3.28 16.97A3.24 3.24 0 0 0 2.8 18.16Z"/></g><g data-rig-layer="1" style="transform-box:view-box;transform-origin:75% 89.58%"><path fill="currentColor" d="M17.25 16.25L17.25 8.25A2.24 2.24 0 0 0 15 6L11.75 6A0.75 0.75 0 0 1 11.75 4.5L15 4.5A3.74 3.74 0 0 1 18.75 8.25L18.75 16.25A0.75 0.75 0 0 1 17.25 16.25Z"/></g><g data-rig-layer="1" style="transform-box:view-box;transform-origin:75% 89.58%"><path fill="currentColor" d="M14.28 3.78L12.56 5.5A0.35 0.35 0 0 0 12.56 5L14.28 6.72A0.75 0.75 0 0 1 13.22 7.78L11.5 6.06A1.14 1.14 0 0 1 11.5 4.44L13.22 2.72A0.75 0.75 0 0 1 14.28 3.78Z"/></g><g data-rig-layer="1" style="transform-box:view-box;transform-origin:75% 89.58%"><path fill="currentColor" fill-rule="evenodd" d="M14.75 18.75L14.75 18.75A3.25 3.25 0 0 0 21.2 19.34A3.25 3.25 0 0 0 14.98 17.55A3.24 3.24 0 0 0 14.75 18.75Z"/></g>',
      mass: [
        [6, 12, 80.87],
        [16.75, 13.23, 68.9],
      ],
    },
  },
  motion: {
    ms: 1050,
    sound: [
      { m: 'air', t: 0.08, v: 0.3, p: 1.1 },
      { m: 'tick', t: 0.2, v: 0.85, p: 1.05 },
    ],
    outline: [
      [-1, 6, 21.5, { x: { push: [[-0.6, 0.15, 0.3]], spring: [7.5, 0.45] }, r: { push: [[-4, 0.15, 0.32]], spring: [6, 0.42] } }],
      [
        -1,
        18,
        21.5,
        {
          x: {
            push: [
              [0.5, 0, 0.08],
              [-1.6, 0.06, 0.24],
            ],
            spring: [7.5, 0.45],
          },
          y: { push: [[-0.6, 0.06, 0.22]], spring: [7.5, 0.5] },
          sq: { push: [[0.07, 0.06, 0.22]], spring: [7.5, 0.45] },
        },
      ],
    ],
    dir: [-1, 0],
  },
})
export default BranchRequest
