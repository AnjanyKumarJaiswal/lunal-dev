'use client'
// Video (video) — Jiggicons, https://jiggicons.com
// Part of the paid Jiggicons set: licensed to the key holder, not for redistribution.
import { createJiggicon } from 'jiggicons-react'

export const Video = createJiggicon({
  v: 1,
  id: 'video',
  name: 'Video',
  category: 'Media',
  svg: {
    outline: {
      markup:
        '<g fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"><g data-rig-layer="0" style="transform-box:view-box;transform-origin:50% 76.04%"><g data-rig-layer="1" style="transform-box:view-box;transform-origin:65.63% 50%"><path d="M15.75 10.54A0.5 0.5 0 0 1 16 10.1L18.99 8.34A1.5 1.5 0 0 1 21.25 9.63L21.25 14.37A1.5 1.5 0 0 1 18.99 15.66L16 13.9A0.5 0.5 0 0 1 15.75 13.46Z"/></g></g><g data-rig-layer="0" style="transform-box:view-box;transform-origin:50% 76.04%"><path d="M5.75 5.75L12.75 5.75A3 3 0 0 1 15.75 8.75L15.75 15.25A3 3 0 0 1 12.75 18.25L5.75 18.25A3 3 0 0 1 2.75 15.25L2.75 8.75A3 3 0 0 1 5.75 5.75Z"/></g></g>',
      mass: [
        [9.25, 12, 190.93],
        [18.8, 12, 52.19],
      ],
    },
    solid: {
      markup:
        '<g data-rig-layer="0" style="transform-box:view-box;transform-origin:50% 76.04%"><g data-rig-layer="1" style="transform-box:view-box;transform-origin:65.63% 50%"><path fill="currentColor" fill-rule="evenodd" d="M17.48 15.65Q17.5 15.45 17.5 15.25L17.5 8.75Q17.5 8.55 17.48 8.35L18.61 7.69A2.25 2.25 0 0 1 22 9.63L22 14.37A2.25 2.25 0 0 1 18.61 16.31L17.48 15.65Z"/></g></g><g data-rig-layer="0" style="transform-box:view-box;transform-origin:50% 76.04%"><path fill="currentColor" fill-rule="evenodd" d="M12.75 5L5.75 5A3.74 3.74 0 0 0 2 8.75L2 15.25A3.74 3.74 0 0 0 5.75 19L12.75 19A3.74 3.74 0 0 0 16.5 15.25L16.5 8.75A3.74 3.74 0 0 0 12.75 5Z"/></g>',
      mass: [
        [9.25, 12, 190.93],
        [17.34, 12, 70.61],
      ],
    },
  },
  motion: {
    ms: 1050,
    sound: [{ m: 'plastic', t: 0.2, v: 0.9 }],
    outline: [
      [
        -1,
        12,
        18.25,
        {
          x: {
            push: [
              [-0.9, 0, 0.12],
              [1.5, 0.1, 0.32],
            ],
            spring: [7, 0.5],
          },
          sq: {
            push: [
              [-0.04, 0, 0.12],
              [0.08, 0.12, 0.3],
            ],
            spring: [7.5, 0.42],
          },
        },
      ],
      [0, 15.75, 12, { s: { push: [[0.16, 0.17, 0.32]], spring: [8, 0.45] } }],
    ],
    dir: [1, 0],
  },
})
export default Video
