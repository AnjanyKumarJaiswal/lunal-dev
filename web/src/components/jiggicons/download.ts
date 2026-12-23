'use client'
// Download (download) — Jiggicons, https://jiggicons.com
import { createJiggicon } from 'jiggicons-react'

export const Download = createJiggicon({
  v: 1,
  id: 'download',
  name: 'Download',
  category: 'Arrows & navigation',
  svg: {
    outline: {
      markup:
        '<g fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"><g data-rig-layer="1" style="transform-box:view-box;transform-origin:50% 89.58%"><path d="M3.25 14.25L3.25 17.75A3 3 0 0 0 6.25 20.75L17.75 20.75A3 3 0 0 0 20.75 17.75L20.75 14.25"/></g><g data-rig-layer="0" style="transform-box:view-box;transform-origin:50% 37.5%"><path d="M12 3.25L12 15.25M7.5 10.75L11.58 14.83A0.6 0.6 0 0 0 12.42 14.83L16.5 10.75"/></g></g>',
      mass: [
        [12, 10.76, 37.44],
        [12, 18.99, 43.65],
      ],
    },
    solid: {
      markup:
        '<g data-rig-layer="1" style="transform-box:view-box;transform-origin:50% 89.58%"><path fill="currentColor" fill-rule="evenodd" d="M7.78 13.5L4.25 13.5A1.74 1.74 0 0 0 2.5 15.25L2.5 17.75A3.74 3.74 0 0 0 6.25 21.5L17.75 21.5A3.74 3.74 0 0 0 21.5 17.75L21.5 15.25A1.74 1.74 0 0 0 19.75 13.5L16.22 13.5L13.66 16.06Q13.55 16.18 13.42 16.28A1.75 1.75 0 0 1 10.58 16.28Q10.45 16.18 10.34 16.06L7.78 13.5Z"/></g><g data-rig-layer="0" style="transform-box:view-box;transform-origin:50% 37.5%"><path fill="currentColor" fill-rule="evenodd" d="M12.75 13.44L12.75 3.25A0.75 0.75 0 0 0 11.25 3.25L11.25 13.44L8.03 10.22A0.75 0.75 0 0 0 6.75 10.75A0.75 0.75 0 0 0 6.97 11.28L11.05 15.36Q11.17 15.48 11.32 15.57A0.75 0.75 0 0 0 12.68 15.57Q12.83 15.48 12.95 15.36L17.03 11.28A0.75 0.75 0 0 0 15.97 10.22L12.75 13.44Z"/></g>',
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
              [-1.6, 0, 0.16],
              [3.6, 0.14, 0.32],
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
              [-1.8, 0, 0.16],
              [1, 0.14, 0.32],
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
export default Download
