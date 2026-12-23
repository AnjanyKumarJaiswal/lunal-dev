'use client'
// Subtract (subtract) — Jiggicons, https://jiggicons.com
// Part of the paid Jiggicons set: licensed to the key holder, not for redistribution.
import { createJiggicon } from 'jiggicons-react'

export const Subtract = createJiggicon({
  v: 1,
  id: 'subtract',
  name: 'Subtract',
  category: 'Interface',
  svg: {
    outline: {
      markup:
        '<g fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"><g data-rig-layer="0" style="transform-box:view-box;transform-origin:50% 50%"><path d="M3.25 12L20.75 12"/></g></g>',
      mass: [
        [12, 12, 28.01],
        [12, 12, 0],
      ],
    },
    solid: {
      markup:
        '<g data-rig-layer="0" style="transform-box:view-box;transform-origin:50% 50%"><path fill="currentColor" d="M3.25 11.25L20.75 11.25A0.75 0.75 0 0 1 20.75 12.75L3.25 12.75A0.75 0.75 0 0 1 3.25 11.25Z"/></g>',
      mass: [
        [12, 12, 28.01],
        [12, 12, 0],
      ],
    },
  },
  motion: {
    ms: 900,
    sound: [{ m: 'plastic', t: 0.13, v: 0.8, p: 1.1 }],
    outline: [
      [
        -1,
        12,
        12,
        {
          y: { push: [[0.5, 0.06, 0.24]], spring: [8, 0.5] },
          sq: {
            push: [
              [0.1, 0, 0.1],
              [-0.32, 0.06, 0.26],
            ],
            spring: [7.5, 0.42],
          },
        },
      ],
      [
        -1,
        10.8,
        10.8,
        {
          y: { push: [[0.4, 0.09, 0.28]], spring: [7, 0.45] },
          sq: {
            push: [
              [0.08, 0.03, 0.13],
              [-0.26, 0.09, 0.3],
            ],
            spring: [6.5, 0.4],
          },
        },
      ],
    ],
  },
})
export default Subtract
