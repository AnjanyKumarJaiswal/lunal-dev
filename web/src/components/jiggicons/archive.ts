'use client'
// Archive (archive) — Jiggicons, https://jiggicons.com
// Part of the paid Jiggicons set: licensed to the key holder, not for redistribution.
import { createJiggicon } from 'jiggicons-react'

export const Archive = createJiggicon({
  v: 1,
  id: 'archive',
  name: 'Archive',
  category: 'Files & office',
  svg: {
    outline: {
      markup:
        '<g fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"><g data-rig-layer="0" style="transform-box:view-box;transform-origin:50% 85.42%"><path d="M4.75 8.75L19.25 8.75A0.5 0.5 0 0 1 19.75 9.25L19.75 17.5A2.75 2.75 0 0 1 17 20.25L7 20.25A2.75 2.75 0 0 1 4.25 17.5L4.25 9.25A0.5 0.5 0 0 1 4.75 8.75Z"/></g><g data-rig-layer="0" style="transform-box:view-box;transform-origin:50% 85.42%"><path d="M10 12L14 12"/></g><g data-rig-layer="0" style="transform-box:view-box;transform-origin:50% 85.42%"><g data-rig-layer="1" style="transform-box:view-box;transform-origin:50% 36.46%"><path d="M4.5 3.75L19.5 3.75A1.75 1.75 0 0 1 21.25 5.5L21.25 7A1.75 1.75 0 0 1 19.5 8.75L4.5 8.75A1.75 1.75 0 0 1 2.75 7L2.75 5.5A1.75 1.75 0 0 1 4.5 3.75Z"/></g></g></g>',
      mass: [
        [12, 14.3, 222.83],
        [12, 6.25, 124.63],
      ],
    },
    solid: {
      markup:
        '<g data-rig-layer="0" style="transform-box:view-box;transform-origin:50% 85.42%"><path fill="currentColor" fill-rule="evenodd" d="M3.5 10.35Q3.99 10.5 4.5 10.5L19.5 10.5Q20.01 10.5 20.5 10.35L20.5 17.5A3.49 3.49 0 0 1 17 21L7 21A3.49 3.49 0 0 1 3.5 17.5L3.5 10.35ZM10 11.25L14 11.25A0.75 0.75 0 0 1 14 12.75L10 12.75A0.75 0.75 0 0 1 10 11.25Z"/></g><g data-rig-layer="0" style="transform-box:view-box;transform-origin:50% 85.42%"><g data-rig-layer="1" style="transform-box:view-box;transform-origin:50% 36.46%"><path fill="currentColor" fill-rule="evenodd" d="M19.5 3L4.5 3A2.49 2.49 0 0 0 2 5.5L2 7A2.49 2.49 0 0 0 4.5 9.5L19.5 9.5A2.49 2.49 0 0 0 22 7L22 5.5A2.49 2.49 0 0 0 19.5 3Z"/></g></g>',
      mass: [
        [12, 12.75, 270.32],
        [12, 6.25, 124.63],
      ],
    },
  },
  motion: {
    ms: 1100,
    sound: [
      { m: 'cardboard', t: 0.05, v: 0.3, p: 1.1 },
      { m: 'cardboard', t: 0.36, v: 1 },
    ],
    outline: [
      [-1, 12, 20.5, { sq: { push: [[0.07, 0.33, 0.44]], spring: [7, 0.45] } }],
      [0, 12, 8.75, { y: { push: [[-2.6, 0.035, 0.32]], spring: [7.2, 0.57] }, r: { push: [[-6, 0.05, 0.3]], spring: [4.8, 0.46] } }],
    ],
    dir: [0, -1],
  },
})
export default Archive
