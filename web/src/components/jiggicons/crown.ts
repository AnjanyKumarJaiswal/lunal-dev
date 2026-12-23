'use client'
// Crown (crown) — Jiggicons, https://jiggicons.com
// Part of the paid Jiggicons set: licensed to the key holder, not for redistribution.
import { createJiggicon } from 'jiggicons-react'

export const Crown = createJiggicon({
  v: 1,
  id: 'crown',
  name: 'Crown',
  category: 'Home & objects',
  svg: {
    outline: {
      markup:
        '<g fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"><g data-rig-layer="0" style="transform-box:view-box;transform-origin:50% 85.42%"><path d="M18.17 15.5L19.58 9.52A0.15 0.15 0 0 0 19.33 9.37L17.36 11.24A1.64 1.64 0 0 1 14.78 10.84L12.13 6.04A0.15 0.15 0 0 0 11.87 6.04L9.22 10.84A1.64 1.64 0 0 1 6.64 11.24L4.67 9.37A0.15 0.15 0 0 0 4.42 9.52L5.83 15.5L5 15.5Q4.65 15.5 4.32 15.62L2.96 9.86A1.65 1.65 0 0 1 5.7 8.28L7.67 10.15A0.15 0.15 0 0 0 7.91 10.12L10.56 5.32A1.65 1.65 0 0 1 13.44 5.32L16.09 10.12A0.15 0.15 0 0 0 16.33 10.15L18.3 8.28A1.65 1.65 0 0 1 21.04 9.86L19.68 15.62Q19.35 15.5 19 15.5L18.17 15.5Z" fill="currentColor" stroke="none" fill-rule="evenodd"/></g><g data-rig-layer="0" style="transform-box:view-box;transform-origin:50% 85.42%"><path d="M5 16.25L19 16.25A1.25 1.25 0 0 1 20.25 17.5L20.25 18.5A1.25 1.25 0 0 1 19 19.75L5 19.75A1.25 1.25 0 0 1 3.75 18.5L3.75 17.5A1.25 1.25 0 0 1 5 16.25Z"/></g><g data-rig-layer="0" style="transform-box:view-box;transform-origin:50% 85.42%"><g data-rig-layer="1" style="transform-box:view-box;transform-origin:50% 51.04%"><path d="M10.75 12.25A1.25 1.25 0 0 1 13.25 12.25A1.25 1.25 0 0 1 10.75 12.25Z" fill="currentColor" stroke="none"/></g></g></g>',
      mass: [
        [12, 14.92, 153.27],
        [12, 12.25, 4.89],
      ],
    },
    solid: {
      markup:
        '<g data-rig-layer="0" style="transform-box:view-box;transform-origin:50% 85.42%"><path fill="currentColor" fill-rule="evenodd" d="M2.85 9.05Q2.83 9.29 2.88 9.53L4.09 14.64Q4.53 14.5 5 14.5L19 14.5Q19.47 14.5 19.91 14.64L21.12 9.53A1.55 1.55 0 0 0 18.54 8.05L16.42 10.06A0.25 0.25 0 0 1 16.03 10L13.36 5.16A1.55 1.55 0 0 0 10.64 5.16L7.97 10A0.25 0.25 0 0 1 7.58 10.06L5.46 8.05A1.55 1.55 0 0 0 2.85 9.05ZM12 11A1.25 1.25 0 0 0 12 13.5A1.25 1.25 0 0 0 12 11Z"/></g><g data-rig-layer="0" style="transform-box:view-box;transform-origin:50% 85.42%"><path fill="currentColor" fill-rule="evenodd" d="M4.26 15.64Q4.62 15.5 5 15.5L19 15.5A1.99 1.99 0 0 1 21 17.5L21 18.5A1.99 1.99 0 0 1 19 20.5L5 20.5A1.99 1.99 0 0 1 3 18.5L3 17.5A1.98 1.98 0 0 1 4.26 15.64Z"/></g>',
      mass: [
        [12, 14.81, 288.04],
        [12, 12, 0],
      ],
    },
  },
  motion: {
    ms: 1150,
    sound: [
      { m: 'coin', t: 0.3, v: 1, p: 0.8 },
      { m: 'glass', t: 0.42, v: 0.25, p: 1.6 },
    ],
    outline: [
      [
        -1,
        12,
        20.5,
        {
          y: { push: [[-2.2, 0.02, 0.3]], spring: [6.2, 0.6] },
          r: {
            push: [
              [-6, 0.02, 0.22],
              [3, 0.24, 0.38],
            ],
            spring: [5.2, 0.4],
          },
          sq: {
            push: [
              [-0.05, 0.02, 0.18],
              [0.11, 0.26, 0.37],
            ],
            spring: [6.8, 0.42],
          },
        },
      ],
      [0, 12, 12.25, { s: { push: [[0.45, 0.31, 0.46]], spring: [8, 0.4] } }],
    ],
    dir: [0, 1],
  },
})
export default Crown
