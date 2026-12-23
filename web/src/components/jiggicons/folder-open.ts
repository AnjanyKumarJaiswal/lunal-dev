'use client'
// Folder open (folder-open) — Jiggicons, https://jiggicons.com
// Part of the paid Jiggicons set: licensed to the key holder, not for redistribution.
import { createJiggicon } from 'jiggicons-react'

export const FolderOpen = createJiggicon({
  v: 1,
  id: 'folder-open',
  name: 'Folder open',
  category: 'Files & office',
  svg: {
    outline: {
      markup:
        '<g fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"><g data-rig-layer="0" style="transform-box:view-box;transform-origin:50% 83.33%"><path d="M2.75 18L2.75 7A2.25 2.25 0 0 1 5 4.75L8.6 4.75C9.3 4.75 9.9 5 10.4 5.5L11.4 6.5C11.7 6.8 12.1 7 12.6 7L16.25 7A2.25 2.25 0 0 1 18.5 9.25L18.5 10.75"/></g><g data-rig-layer="0" style="transform-box:view-box;transform-origin:50% 83.33%"><g data-rig-layer="1" style="transform-box:view-box;transform-origin:50% 80.21%"><path d="M6.01 11.67A1.75 1.75 0 0 1 7.55 10.75L18.64 10.75A1.75 1.75 0 0 1 20.26 13.17L18.32 17.86A2.25 2.25 0 0 1 16.24 19.25L4.04 19.25A1.25 1.25 0 0 1 2.93 17.41Z"/></g></g></g>',
      mass: [
        [8.34, 8.76, 49.12],
        [11.77, 15.07, 162.52],
      ],
    },
    solid: {
      markup:
        '<g data-rig-layer="0" style="transform-box:view-box;transform-origin:50% 83.33%"><path fill="currentColor" fill-rule="evenodd" d="M2 7A3 3 0 0 1 5 4L8.6 4Q9.27 4 9.86 4.25Q10.45 4.49 10.93 4.97L11.93 5.97Q12.07 6.11 12.23 6.18Q12.4 6.25 12.6 6.25L16.25 6.25A3 3 0 0 1 19.24 9.05Q18.94 9 18.64 9L7.55 9A3.49 3.49 0 0 0 4.46 10.85L2 15.45L2 7Z"/></g><g data-rig-layer="0" style="transform-box:view-box;transform-origin:50% 83.33%"><g data-rig-layer="1" style="transform-box:view-box;transform-origin:50% 80.21%"><path fill="currentColor" fill-rule="evenodd" d="M5.73 10.78Q5.5 11.03 5.34 11.32L2.27 17.06A2 2 0 0 0 4.04 20L16.24 20A2.99 2.99 0 0 0 19.02 18.14L20.95 13.45A2.5 2.5 0 0 0 18.64 10L7.55 10A2.49 2.49 0 0 0 5.73 10.78Z"/></g></g>',
      mass: [
        [10.29, 12.5, 249.7],
        [11.77, 15.07, 162.52],
      ],
    },
  },
  motion: {
    ms: 1150,
    sound: [
      { m: 'paper', t: 0.05, v: 0.3 },
      { m: 'cardboard', t: 0.29, v: 0.85 },
      { m: 'cardboard', t: 0.44, v: 0.4, p: 1.1 },
    ],
    outline: [
      [
        -1,
        12,
        20,
        {
          y: { push: [[-2.1, 0.02, 0.3]], spring: [6.2, 0.6] },
          sq: {
            push: [
              [-0.05, 0.02, 0.18],
              [0.11, 0.25, 0.36],
            ],
            spring: [6.8, 0.42],
          },
        },
      ],
      [0, 12, 19.25, { x: { push: [[0.5, 0.27, 0.48]], spring: [6.2, 0.36] }, sq: { push: [[0.2, 0.27, 0.48]], spring: [6.2, 0.36] } }],
    ],
    dir: [0, 1],
  },
})
export default FolderOpen
