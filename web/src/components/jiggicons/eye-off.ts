'use client'
// Eye off (eye-off) — Jiggicons, https://jiggicons.com
// Part of the paid Jiggicons set: licensed to the key holder, not for redistribution.
import { createJiggicon } from 'jiggicons-react'

export const EyeOff = createJiggicon({
  v: 1,
  id: 'eye-off',
  name: 'Eye off',
  category: 'People & health',
  svg: {
    outline: {
      markup:
        '<g fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"><g data-rig-layer="0" style="transform-box:view-box;transform-origin:50% 50%"><g data-rig-layer="1" style="transform-box:view-box;transform-origin:50% 50%"><path d="M19.23 16.4Q19.3 16.33 19.37 16.26A10.57 10.57 0 0 0 21.96 12.25A0.75 0.75 0 0 0 21.96 11.75A10.57 10.57 0 0 0 8.88 5.22Q8.57 5.31 8.26 5.43L9.44 6.61A9.07 9.07 0 0 1 20.45 12A9.07 9.07 0 0 1 18.33 15.19Q18.25 15.26 18.17 15.34L19.23 16.4ZM14.56 17.39L15.74 18.57Q15.43 18.69 15.12 18.78A10.57 10.57 0 0 1 2.04 12.25A0.75 0.75 0 0 1 2.04 11.75A10.57 10.57 0 0 1 4.63 7.74Q4.7 7.67 4.77 7.6L5.83 8.66Q5.75 8.74 5.67 8.81A9.07 9.07 0 0 0 3.55 12A9.07 9.07 0 0 0 14.56 17.39Z" fill="currentColor" stroke="none" fill-rule="evenodd"/></g></g><g data-rig-layer="0" style="transform-box:view-box;transform-origin:50% 50%"><g data-rig-layer="1" style="transform-box:view-box;transform-origin:50% 50%"><path d="M15.86 13.04A4 4 0 0 0 10.96 8.14L12.35 9.52A2.49 2.49 0 0 1 14.48 11.65L15.86 13.04ZM11.65 14.48L13.04 15.86A4 4 0 0 1 8.14 10.96L9.52 12.35A2.49 2.49 0 0 0 11.65 14.48Z" fill="currentColor" stroke="none" fill-rule="evenodd"/></g></g><g data-rig-layer="0" style="transform-box:view-box;transform-origin:50% 50%"><path d="M3.25 3.25L20.75 20.75"/></g></g>',
      mass: [
        [12, 12, 38.89],
        [12, 12, 263.47],
      ],
    },
    solid: {
      markup:
        '<g data-rig-layer="0" style="transform-box:view-box;transform-origin:50% 50%"><g data-rig-layer="1" style="transform-box:view-box;transform-origin:50% 50%"><path fill="currentColor" fill-rule="evenodd" d="M19.04 16.57Q19.21 16.42 19.37 16.26A10.57 10.57 0 0 0 21.96 12.25A0.75 0.75 0 0 0 21.96 11.75A10.57 10.57 0 0 0 8 5.53L10.69 8.22A4 4 0 0 1 15.78 13.31L19.04 16.57ZM13.31 15.78L16 18.47A10.57 10.57 0 0 1 2.04 12.25A0.75 0.75 0 0 1 2.04 11.75A10.57 10.57 0 0 1 4.63 7.74Q4.79 7.58 4.96 7.43L8.22 10.69A4 4 0 0 0 13.31 15.78Z"/></g></g><g data-rig-layer="0" style="transform-box:view-box;transform-origin:50% 50%"><path fill="currentColor" d="M3.78 2.72L21.28 20.22A0.75 0.75 0 0 1 20.22 21.28L2.72 3.78A0.75 0.75 0 0 1 3.78 2.72Z"/></g>',
      mass: [
        [12, 12, 38.89],
        [12, 12, 213.21],
      ],
    },
  },
  motion: {
    ms: 1100,
    sound: [{ m: 'cloth', t: 0.1, v: 0.6, p: 1.25 }],
    outline: [
      [
        -1,
        12,
        12,
        {
          x: {
            push: [
              [0.9, 0.24, 0.32],
              [-0.9, 0.31, 0.39],
              [0.7, 0.38, 0.46],
              [-0.35, 0.45, 0.53],
            ],
            spring: [9, 0.35],
          },
        },
      ],
      [0, 12, 12, { sq: { push: [[0.2, 0.02, 0.2]], spring: [10, 0.6] }, s: { push: [[-0.14, 0.02, 0.2]], spring: [10, 0.6] } }],
    ],
    dir: [1, 0],
  },
})
export default EyeOff
