'use client'
// Code (code) — Jiggicons, https://jiggicons.com
// Part of the paid Jiggicons set: licensed to the key holder, not for redistribution.
import { createJiggicon } from 'jiggicons-react'

export const Code = createJiggicon({
  v: 1,
  id: 'code',
  name: 'Code',
  category: 'Technology',
  svg: {
    outline: {
      markup:
        '<g fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"><g data-rig-layer="1" style="transform-box:view-box;transform-origin:20.83% 50%"><path d="M7.5 6.75L3.11 11.6A0.6 0.6 0 0 0 3.11 12.4L7.5 17.25"/></g><g data-rig-layer="2" style="transform-box:view-box;transform-origin:79.17% 50%"><path d="M16.5 6.75L20.89 11.6A0.6 0.6 0 0 1 20.89 12.4L16.5 17.25"/></g><g data-rig-layer="3" style="transform-box:view-box;transform-origin:50% 50%"><path d="M10.25 19.25L13.75 4.75"/></g></g>',
      mass: [
        [12, 12, 0],
        [5.34, 12, 22.7],
        [18.66, 12, 22.7],
        [12, 12, 24.14],
      ],
    },
    solid: {
      markup:
        '<g data-rig-layer="1" style="transform-box:view-box;transform-origin:20.83% 50%"><path fill="currentColor" fill-rule="evenodd" d="M8.06 7.25L3.76 12L8.06 16.75A0.75 0.75 0 0 1 6.94 17.75L2.56 12.91A1.34 1.34 0 0 1 2.56 11.09L6.94 6.25A0.75 0.75 0 0 1 8.06 7.25Z"/></g><g data-rig-layer="2" style="transform-box:view-box;transform-origin:79.17% 50%"><path fill="currentColor" fill-rule="evenodd" d="M21.44 11.09L17.06 6.25A0.75 0.75 0 0 0 15.94 7.25L20.24 12L15.94 16.75A0.75 0.75 0 0 0 17.06 17.75L21.44 12.91A1.34 1.34 0 0 0 21.44 11.09Z"/></g><g data-rig-layer="3" style="transform-box:view-box;transform-origin:50% 50%"><path fill="currentColor" d="M9.52 19.07L13.02 4.57A0.75 0.75 0 0 1 14.48 4.93L10.98 19.43A0.75 0.75 0 0 1 9.52 19.07Z"/></g>',
      mass: [
        [12, 12, 0],
        [5.34, 12, 22.7],
        [18.66, 12, 22.7],
        [12, 12, 24.14],
      ],
    },
  },
  motion: {
    ms: 1100,
    sound: [
      { m: 'air', t: 0.08, v: 0.25, p: 1.3 },
      { m: 'plastic', t: 0.31, v: 0.85, p: 1.2 },
    ],
    outline: [
      [-1, 12, 12, {}],
      [
        -1,
        5,
        12,
        {
          x: {
            push: [
              [-1.5, 0.02, 0.24],
              [0.4, 0.22, 0.34],
            ],
            spring: [7.5, 0.48],
          },
        },
      ],
      [
        -1,
        19,
        12,
        {
          x: {
            push: [
              [1.5, 0.02, 0.24],
              [-0.4, 0.22, 0.34],
            ],
            spring: [7.5, 0.48],
          },
        },
      ],
      [
        -1,
        12,
        12,
        {
          r: {
            push: [
              [-16, 0.04, 0.24],
              [6, 0.24, 0.38],
            ],
            spring: [6, 0.4],
          },
          s: {
            push: [
              [0.1, 0.06, 0.22],
              [-0.06, 0.26, 0.36],
            ],
            spring: [7, 0.45],
          },
        },
      ],
    ],
  },
})
export default Code
