'use client'
// Image (image) — Jiggicons, https://jiggicons.com
// Part of the paid Jiggicons set: licensed to the key holder, not for redistribution.
import { createJiggicon } from 'jiggicons-react'

export const Image = createJiggicon({
  v: 1,
  id: 'image',
  name: 'Image',
  category: 'Media',
  svg: {
    outline: {
      markup:
        '<g fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"><g data-rig-layer="0" style="transform-box:view-box;transform-origin:50% 10.42%"><path d="M6.25 3.25L17.75 3.25A3 3 0 0 1 20.75 6.25L20.75 17.75A3 3 0 0 1 17.75 20.75L6.25 20.75A3 3 0 0 1 3.25 17.75L3.25 6.25A3 3 0 0 1 6.25 3.25Z"/></g><g data-rig-layer="0" style="transform-box:view-box;transform-origin:50% 10.42%"><g data-rig-layer="1" style="transform-box:view-box;transform-origin:64.58% 35.42%"><path d="M13.75 8.5A1.75 1.75 0 0 1 17.25 8.5A1.75 1.75 0 0 1 13.75 8.5Z"/></g></g><g data-rig-layer="0" style="transform-box:view-box;transform-origin:50% 10.42%"><path d="M3.25 16.25L7.69 11.81A1.5 1.5 0 0 1 9.81 11.81L12.44 14.44A1.5 1.5 0 0 0 14.56 14.44L14.94 14.06A1.5 1.5 0 0 1 17.06 14.06L20.75 17.75"/></g></g>',
      mass: [
        [11.99, 12.21, 384.92],
        [15.5, 8.5, 19.63],
      ],
    },
    solid: {
      markup:
        '<g data-rig-layer="0" style="transform-box:view-box;transform-origin:50% 10.42%"><path fill="currentColor" fill-rule="evenodd" d="M17.75 2.5L6.25 2.5A3.74 3.74 0 0 0 2.5 6.25L2.5 14.17L6.28 10.4Q6.75 9.92 7.36 9.66A3.49 3.49 0 0 1 10.14 9.66Q10.75 9.92 11.22 10.4L13.5 12.67L13.53 12.65Q14 12.17 14.61 11.91A3.49 3.49 0 0 1 17.39 11.91Q18 12.17 18.47 12.65L21.5 15.67L21.5 6.25A3.74 3.74 0 0 0 17.75 2.5ZM13.18 7.58A2.49 2.49 0 0 0 15.5 11A2.5 2.5 0 0 0 16.42 6.18A2.49 2.49 0 0 0 13.18 7.58Z"/></g><g data-rig-layer="0" style="transform-box:view-box;transform-origin:50% 10.42%"><path fill="currentColor" fill-rule="evenodd" d="M7.16 11.28L2.72 15.72A0.75 0.75 0 0 0 2.5 16.25L2.5 18.5A3 3 0 0 0 5.5 21.5L19.25 21.5A2.24 2.24 0 0 0 21.5 19.25L21.5 17.75A0.75 0.75 0 0 0 21.28 17.22L17.59 13.53A2.24 2.24 0 0 0 14.41 13.53L14.03 13.91A0.75 0.75 0 0 1 12.97 13.91L10.34 11.28A2.24 2.24 0 0 0 7.16 11.28Z"/></g>',
      mass: [
        [11.86, 13.57, 501.18],
        [12, 12, 0],
      ],
    },
  },
  motion: {
    ms: 1200,
    sound: [
      { m: 'glass', t: 0.2, v: 0.22, p: 1.3 },
      { m: 'wood', t: 0.3, v: 0.8, p: 1.05 },
    ],
    outline: [
      [
        -1,
        12,
        2.5,
        {
          r: {
            push: [
              [-7, 0, 0.12],
              [5, 0.13, 0.3],
            ],
            spring: [3.4, 0.28],
          },
        },
      ],
      [0, 15.5, 8.5, { s: { push: [[0.35, 0.12, 0.3]], spring: [7, 0.4] } }],
    ],
    dir: [-1, 0],
  },
})
export default Image
