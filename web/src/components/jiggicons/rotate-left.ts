'use client'
// Rotate left (rotate-left) — Jiggicons, https://jiggicons.com
// Part of the paid Jiggicons set: licensed to the key holder, not for redistribution.
import { createJiggicon } from 'jiggicons-react'

export const RotateLeft = createJiggicon({
  v: 1,
  id: 'rotate-left',
  name: 'Rotate left',
  category: 'Arrows & navigation',
  svg: {
    outline: {
      markup:
        '<g fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"><g data-rig-layer="0" style="transform-box:view-box;transform-origin:67.71% 67.71%"><path d="M13.5 11.25L19 11.25A2.25 2.25 0 0 1 21.25 13.5L21.25 19A2.25 2.25 0 0 1 19 21.25L13.5 21.25A2.25 2.25 0 0 1 11.25 19L11.25 13.5A2.25 2.25 0 0 1 13.5 11.25Z"/></g><g data-rig-layer="1" style="transform-box:view-box;transform-origin:70.83% 62.5%"><path d="M20.93 4.19A11.5 11.5 0 0 0 5.5 15M8.25 12.25L5.92 14.58A0.6 0.6 0 0 1 5.08 14.58L2.75 12.25"/></g></g>',
      mass: [
        [16.25, 16.25, 124.52],
        [10.11, 8.45, 45.1],
        [12, 12, 0],
        [12, 12, 0],
      ],
    },
    solid: {
      markup:
        '<g data-rig-layer="0" style="transform-box:view-box;transform-origin:67.71% 67.71%"><path fill="currentColor" fill-rule="evenodd" d="M13.5 10.5L19 10.5A3 3 0 0 1 22 13.5L22 19A3 3 0 0 1 19 22L13.5 22A3 3 0 0 1 10.5 19L10.5 13.5A3 3 0 0 1 13.5 10.5Z"/></g><g data-rig-layer="1" style="transform-box:view-box;transform-origin:70.83% 62.5%"><path fill="currentColor" fill-rule="evenodd" d="M18.43 4.34Q19.58 4.5 20.67 4.89A0.75 0.75 0 0 0 21.19 3.49A12.21 12.21 0 0 0 12.77 3.5A12.2 12.2 0 0 0 7.64 7.1A12.21 12.21 0 0 0 5.03 12.38Q4.93 12.84 4.87 13.31L3.28 11.72A0.75 0.75 0 0 0 2.22 12.78L4.55 15.11Q4.67 15.23 4.82 15.32A0.75 0.75 0 0 0 6.18 15.32Q6.33 15.23 6.45 15.11L8.78 12.78A0.75 0.75 0 0 0 7.72 11.72L6.44 13Q6.47 12.85 6.5 12.7A10.72 10.72 0 0 1 10.83 6.19A10.71 10.71 0 0 1 18.43 4.34Z"/></g>',
      mass: [
        [16.25, 16.25, 124.52],
        [10.11, 8.45, 45.1],
        [12, 12, 0],
        [12, 12, 0],
      ],
    },
  },
  motion: {
    ms: 1100,
    sound: [
      { m: 'air', t: 0.12, v: 0.45 },
      { m: 'wood', t: 0.5, v: 0.8, p: 1.05 },
    ],
    outline: [
      [
        -1,
        16.25,
        16.25,
        { r: { push: [[7, 0, 0.12]], turn: [[-90, 0.1, 0.44]], spring: [4.4, 0.6] }, s: { push: [[-0.07, 0.1, 0.4]], spring: [6, 0.55] } },
      ],
      [
        -1,
        17,
        15,
        {
          r: {
            push: [
              [8, 0, 0.1],
              [-26, 0.06, 0.3],
            ],
            spring: [5.4, 0.45],
          },
        },
      ],
      [
        -1,
        16.25,
        16.25,
        {
          r: {
            push: [
              [5, 0, 0.12],
              [-17, 0.1, 0.38],
            ],
            spring: [4.6, 0.42],
          },
        },
      ],
      [-1, 15.85, 14.95, { r: { follow: [2, 'r'], gain: 1.7, spring: [3.6, 0.4] } }],
    ],
    dir: [-1, 0],
  },
})
export default RotateLeft
