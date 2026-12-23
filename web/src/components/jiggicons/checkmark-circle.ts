'use client'
// Checkmark circle (checkmark-circle) — Jiggicons, https://jiggicons.com
// Part of the paid Jiggicons set: licensed to the key holder, not for redistribution.
import { createJiggicon } from 'jiggicons-react'

export const CheckmarkCircle = createJiggicon({
  v: 1,
  id: 'checkmark-circle',
  name: 'Checkmark circle',
  category: 'Time & status',
  svg: {
    outline: {
      markup:
        '<g fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"><g data-rig-layer="0" style="transform-box:view-box;transform-origin:50% 50%"><path d="M2.75 12A9.25 9.25 0 0 1 21.25 12A9.25 9.25 0 0 1 2.75 12Z"/></g><g data-rig-layer="0" style="transform-box:view-box;transform-origin:50% 50%"><g data-rig-layer="1" style="transform-box:view-box;transform-origin:50% 50%"><path d="M7.25 12.25L10.13 15.13A0.5 0.5 0 0 0 10.85 15.12L16.75 8.75"/></g></g></g>',
      mass: [
        [12, 12, 314.15],
        [12.06, 12.49, 22.1],
      ],
    },
    solid: {
      markup:
        '<g data-rig-layer="0" style="transform-box:view-box;transform-origin:50% 50%"><path fill="currentColor" fill-rule="evenodd" d="M2 12A9.99 9.99 0 0 1 13.82 2.17A9.99 9.99 0 0 1 21.3 15.68A9.98 9.98 0 0 1 8.32 21.3A9.98 9.98 0 0 1 2 12ZM10.48 14.42L7.78 11.72A0.75 0.75 0 0 0 6.72 12.78L9.6 15.66A1.24 1.24 0 0 0 11.4 15.63L17.3 9.26A0.75 0.75 0 0 0 16.2 8.24L10.48 14.42Z"/></g>',
      mass: [
        [12, 12, 314.15],
        [12, 12, 0],
      ],
    },
  },
  motion: {
    ms: 950,
    sound: [
      { m: 'plastic', t: 0.07, v: 0.85, p: 1.02 },
      { m: 'tick', t: 0.19, v: 0.4, p: 1.15 },
    ],
    outline: [
      [
        -1,
        12,
        12,
        {
          s: {
            push: [
              [-0.09, 0, 0.1],
              [0.04, 0.1, 0.23],
            ],
            spring: [7.5, 0.42],
          },
        },
      ],
      [
        0,
        12,
        12,
        {
          r: {
            push: [
              [-9, 0, 0.11],
              [4, 0.09, 0.24],
            ],
            spring: [7, 0.4],
          },
          s: {
            push: [
              [-0.3, 0, 0.11],
              [0.12, 0.09, 0.25],
            ],
            spring: [8, 0.42],
          },
        },
      ],
    ],
  },
})
export default CheckmarkCircle
