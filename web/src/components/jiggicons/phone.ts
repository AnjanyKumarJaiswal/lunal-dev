'use client'
// Phone (phone) — Jiggicons, https://jiggicons.com
import { createJiggicon } from 'jiggicons-react'

export const Phone = createJiggicon({
  v: 1,
  id: 'phone',
  name: 'Phone',
  category: 'Technology',
  svg: {
    outline: {
      markup:
        '<g fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"><g data-rig-layer="0" style="transform-box:view-box;transform-origin:50% 91.67%"><path d="M9.25 2.75L14.75 2.75A3 3 0 0 1 17.75 5.75L17.75 18.25A3 3 0 0 1 14.75 21.25L9.25 21.25A3 3 0 0 1 6.25 18.25L6.25 5.75A3 3 0 0 1 9.25 2.75Z"/></g><g data-rig-layer="0" style="transform-box:view-box;transform-origin:50% 91.67%"><g data-rig-layer="1" style="transform-box:view-box;transform-origin:50% 75%"><path d="M10.25 18L13.75 18"/></g></g></g>',
      mass: [
        [12, 12, 247.93],
        [12, 18, 7.01],
      ],
    },
    solid: {
      markup:
        '<g data-rig-layer="0" style="transform-box:view-box;transform-origin:50% 91.67%"><path fill="currentColor" fill-rule="evenodd" d="M9.25 2L14.75 2A3.74 3.74 0 0 1 18.5 5.75L18.5 18.25A3.74 3.74 0 0 1 14.75 22L9.25 22A3.74 3.74 0 0 1 5.5 18.25L5.5 5.75A3.74 3.74 0 0 1 9.25 2ZM13.75 17.25L10.25 17.25A0.75 0.75 0 0 0 10.25 18.75L13.75 18.75A0.75 0.75 0 0 0 13.75 17.25Z"/></g>',
      mass: [
        [12, 12, 247.93],
        [12, 12, 0],
      ],
    },
  },
  motion: {
    ms: 1000,
    sound: [{ m: 'plastic', t: 0.33, v: 0.9 }],
    outline: [
      [
        -1,
        12,
        22,
        {
          y: { push: [[-2.1, 0.02, 0.27]], spring: [6.2, 0.6] },
          r: {
            push: [
              [-4.5, 0.02, 0.2],
              [1.8, 0.21, 0.33],
            ],
            spring: [5.5, 0.5],
          },
          sq: {
            push: [
              [-0.05, 0.02, 0.15],
              [0.1, 0.24, 0.35],
            ],
            spring: [6.8, 0.42],
          },
        },
      ],
      [0, 12, 18, { y: { follow: [0, 'y'], relative: true, spring: [5, 0.35] } }],
    ],
    dir: [0, 1],
  },
})
export default Phone
