'use client'
// Terminal (terminal) — Jiggicons, https://jiggicons.com
// Part of the paid Jiggicons set: licensed to the key holder, not for redistribution.
import { createJiggicon } from 'jiggicons-react'

export const Terminal = createJiggicon({
  v: 1,
  id: 'terminal',
  name: 'Terminal',
  category: 'Technology',
  svg: {
    outline: {
      markup:
        '<g fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"><g data-rig-layer="0" style="transform-box:view-box;transform-origin:50% 85.42%"><path d="M5.75 4.25L18.25 4.25A3 3 0 0 1 21.25 7.25L21.25 16.75A3 3 0 0 1 18.25 19.75L5.75 19.75A3 3 0 0 1 2.75 16.75L2.75 7.25A3 3 0 0 1 5.75 4.25Z"/></g><g data-rig-layer="0" style="transform-box:view-box;transform-origin:50% 85.42%"><g data-rig-layer="1" style="transform-box:view-box;transform-origin:36.46% 50%"><path d="M7.25 9.5L9.79 11.62A0.5 0.5 0 0 1 9.79 12.38L7.25 14.5"/></g></g><g data-rig-layer="0" style="transform-box:view-box;transform-origin:50% 85.42%"><g data-rig-layer="2" style="transform-box:view-box;transform-origin:60.42% 61.46%"><path d="M12.5 14.75L16.5 14.75"/></g></g></g>',
      mass: [
        [12, 12, 327.93],
        [8.49, 12, 12.99],
        [14.5, 14.75, 7.76],
      ],
    },
    solid: {
      markup:
        '<g data-rig-layer="0" style="transform-box:view-box;transform-origin:50% 85.42%"><path fill="currentColor" fill-rule="evenodd" d="M18.25 3.5L5.75 3.5A3.74 3.74 0 0 0 2 7.25L2 16.75A3.74 3.74 0 0 0 5.75 20.5L18.25 20.5A3.74 3.74 0 0 0 22 16.75L22 7.25A3.74 3.74 0 0 0 18.25 3.5ZM7.73 8.92L10.27 11.04A1.24 1.24 0 0 1 10.27 12.96L7.73 15.08A0.75 0.75 0 0 1 6.67 14.98A0.75 0.75 0 0 1 6.77 13.92L9.08 12L6.77 10.08A0.75 0.75 0 0 1 7.18 8.75A0.75 0.75 0 0 1 7.73 8.92ZM16.5 14L12.5 14A0.75 0.75 0 0 0 12.5 15.5L16.5 15.5A0.75 0.75 0 0 0 16.5 14Z"/></g>',
      mass: [
        [12, 12, 327.93],
        [12, 12, 0],
        [12, 12, 0],
      ],
    },
  },
  motion: {
    ms: 1100,
    sound: [
      { m: 'plastic', t: 0.1, v: 0.9, p: 1.05 },
      { m: 'blip', t: 0.42, v: 0.25, p: 1.2 },
    ],
    outline: [
      [-1, 12, 20.5, { sq: { push: [[0.035, 0.04, 0.16]], spring: [7.8, 0.4] } }],
      [
        0,
        8.75,
        12,
        {
          x: {
            push: [
              [-0.7, 0, 0.08],
              [2, 0.06, 0.22],
            ],
            spring: [8, 0.45],
          },
          sq: { push: [[0.08, 0.06, 0.18]], spring: [8, 0.45] },
        },
      ],
      [
        0,
        14.5,
        14.75,
        {
          x: { push: [[0.5, 0.08, 0.2]], spring: [8, 0.5] },
          o: {
            push: [
              [-1, 0.22, 0.36],
              [-1, 0.5, 0.64],
            ],
            spring: [14, 0.8],
          },
        },
      ],
    ],
    solid: [
      [
        -1,
        12,
        20.5,
        {
          x: {
            push: [
              [-0.25, 0, 0.07],
              [0.6, 0.04, 0.17],
            ],
            spring: [8, 0.5],
          },
          sq: { push: [[0.08, 0.04, 0.16]], spring: [7.8, 0.4] },
        },
      ],
      [
        0,
        8.75,
        12,
        {
          x: {
            push: [
              [-0.7, 0, 0.08],
              [2, 0.06, 0.22],
            ],
            spring: [8, 0.45],
          },
          sq: { push: [[0.08, 0.06, 0.18]], spring: [8, 0.45] },
        },
      ],
      [
        0,
        14.5,
        14.75,
        {
          x: { push: [[0.5, 0.08, 0.2]], spring: [8, 0.5] },
          o: {
            push: [
              [-1, 0.22, 0.36],
              [-1, 0.5, 0.64],
            ],
            spring: [14, 0.8],
          },
        },
      ],
    ],
    dir: [1, 0],
  },
})
export default Terminal
