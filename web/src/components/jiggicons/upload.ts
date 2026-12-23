'use client'
// Upload (upload): Download's arrow turned up.
import { createJiggicon } from 'jiggicons-react'

export const Upload = createJiggicon({
  v: 1,
  id: 'upload',
  name: 'Upload',
  category: 'Arrows & navigation',
  svg: {
    outline: {
      markup:
        '<g fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"><g data-rig-layer="1" style="transform-box:view-box;transform-origin:50% 89.58%"><path d="M3.25 14.25L3.25 17.75A3 3 0 0 0 6.25 20.75L17.75 20.75A3 3 0 0 0 20.75 17.75L20.75 14.25"/></g><g data-rig-layer="0" style="transform-box:view-box;transform-origin:50% 37.5%"><path d="M12 15.25L12 3.25M7.5 7.75L11.58 3.67A0.6 0.6 0 0 1 12.42 3.67L16.5 7.75"/></g></g>',
      mass: [
        [12, 10.76, 37.44],
        [12, 18.99, 43.65],
      ],
    },
    solid: {
      markup:
        '<g data-rig-layer="1" style="transform-box:view-box;transform-origin:50% 89.58%"><path fill="currentColor" fill-rule="evenodd" d="M3.25 13.5A0.75 0.75 0 0 0 2.5 14.25L2.5 17.75A3.74 3.74 0 0 0 6.25 21.5L17.75 21.5A3.74 3.74 0 0 0 21.5 17.75L21.5 14.25A0.75 0.75 0 0 0 20 14.25L20 17.75A2.25 2.25 0 0 1 17.75 20L6.25 20A2.25 2.25 0 0 1 4 17.75L4 14.25A0.75 0.75 0 0 0 3.25 13.5Z"/></g><g data-rig-layer="0" style="transform-box:view-box;transform-origin:50% 37.5%"><path fill="currentColor" fill-rule="evenodd" d="M11.25 15.25L11.25 5.06L8.03 8.28A0.75 0.75 0 0 1 6.97 7.22L11.05 3.14Q11.17 3.02 11.32 2.93A0.75 0.75 0 0 1 12.68 2.93Q12.83 3.02 12.95 3.14L17.03 7.22A0.75 0.75 0 0 1 15.97 8.28L12.75 5.06L12.75 15.25A0.75 0.75 0 0 1 11.25 15.25Z"/></g>',
      mass: [
        [12, 10.76, 37.44],
        [12, 17.4, 144.65],
      ],
    },
  },
  motion: {
    ms: 800,
    sound: [
      { m: 'air', t: 0.17, v: 0.3 },
      { m: 'plastic', t: 0.265, v: 1 },
    ],
    outline: [
      [
        -1,
        12,
        9,
        {
          y: {
            push: [
              [1.6, 0, 0.16],
              [-3.6, 0.14, 0.32],
            ],
            spring: [7.4, 0.54],
          },
        },
      ],
      [-1, 12, 21.5, { y: { push: [[0.9, 0.236, 0.345]], spring: [6.9, 0.33] } }],
    ],
    solid: [
      [
        -1,
        12,
        9,
        {
          y: {
            push: [
              [1.8, 0, 0.16],
              [-1, 0.14, 0.32],
            ],
            spring: [7.4, 0.54],
          },
        },
      ],
      [-1, 12, 21.5, { y: { push: [[0.9, 0.236, 0.345]], spring: [6.9, 0.33] } }],
    ],
    dir: [0, 1],
  },
})
export default Upload
