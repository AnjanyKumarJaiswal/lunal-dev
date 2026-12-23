'use client'
// Panel left contract (panel-left-contract) — Jiggicons, https://jiggicons.com
// Part of the paid Jiggicons set: licensed to the key holder, not for redistribution.
import { createJiggicon } from 'jiggicons-react'

export const PanelLeftContract = createJiggicon({
  v: 1,
  id: 'panel-left-contract',
  name: 'Panel left contract',
  category: 'Interface',
  svg: {
    outline: {
      markup:
        '<g fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"><g data-rig-layer="0" style="transform-box:view-box;transform-origin:50% 50%"><path d="M5.75 4.25L18.25 4.25A3 3 0 0 1 21.25 7.25L21.25 16.75A3 3 0 0 1 18.25 19.75L5.75 19.75A3 3 0 0 1 2.75 16.75L2.75 7.25A3 3 0 0 1 5.75 4.25Z"/></g><g data-rig-layer="2" style="transform-box:view-box;transform-origin:38.54% 50%"><path d="M9.25 4.25L9.25 19.75"/></g><g data-rig-layer="1" style="transform-box:view-box;transform-origin:52.08% 50%"><path d="M18 12L12.5 12M15 9.5L12.78 11.72A0.4 0.4 0 0 0 12.78 12.28L15 14.5"/></g></g>',
      mass: [
        [12, 12, 327.93],
        [14.78, 12, 19.22],
        [9.25, 12, 25.01],
        [12, 12, 0],
        [12, 12, 0],
      ],
    },
    solid: {
      markup:
        '<g data-rig-layer="4" style="transform-box:view-box;transform-origin:91.67% 50%"><path fill="currentColor" fill-rule="evenodd" d="M9.75 19.25L9.75 4.75A1.24 1.24 0 0 1 11 3.5L18.25 3.5A3.74 3.74 0 0 1 22 7.25L22 16.75A3.74 3.74 0 0 1 18.25 20.5L11 20.5A1.24 1.24 0 0 1 9.75 19.25ZM15.53 10.03L14.31 11.25L18 11.25A0.75 0.75 0 0 1 18 12.75L14.31 12.75L15.53 13.97A0.75 0.75 0 0 1 14.47 15.03L12.25 12.81Q12.17 12.73 12.11 12.64A0.75 0.75 0 0 1 12.11 11.36Q12.17 11.27 12.25 11.19L14.47 8.97A0.75 0.75 0 0 1 15.53 10.03Z"/></g><g data-rig-layer="3" style="transform-box:view-box;transform-origin:8.33% 50%"><path fill="currentColor" fill-rule="evenodd" d="M5.38 3.5L7.5 3.5A1.24 1.24 0 0 1 8.75 4.75L8.75 19.25A1.24 1.24 0 0 1 7.5 20.5L5.38 20.5A3.37 3.37 0 0 1 2 17.13L2 6.88A3.37 3.37 0 0 1 5.38 3.5Z"/></g>',
      mass: [
        [12, 12, 0],
        [12, 12, 0],
        [12, 12, 0],
        [5.47, 12, 109.19],
        [15.74, 12, 201.54],
      ],
    },
  },
  motion: {
    ms: 1050,
    sound: [
      { m: 'air', t: 0.07, v: 0.25, p: 1.2 },
      { m: 'blip', t: 0.27, v: 0.85, p: 0.98 },
    ],
    outline: [
      [-1, 12, 12, {}],
      [
        -1,
        12.5,
        12,
        {
          x: {
            push: [
              [0.5, 0, 0.1],
              [-2.1, 0.08, 0.3],
            ],
            spring: [7, 0.5],
          },
          sq: { push: [[0.14, 0.09, 0.24]], spring: [8, 0.45] },
        },
      ],
      [-1, 9.25, 12, { x: { push: [[-2, 0.09, 0.31]], spring: [7, 0.5] } }],
      [-1, 2, 12, { sq: { push: [[-0.1481, 0.09, 0.31]], spring: [7, 0.5] }, s: { push: [[-0.1481, 0.09, 0.31]], spring: [7, 0.5] } }],
      [-1, 22, 12, { sq: { push: [[0.0816, 0.09, 0.31]], spring: [7, 0.5] }, s: { push: [[0.0816, 0.09, 0.31]], spring: [7, 0.5] } }],
    ],
    dir: [-1, 0],
  },
})
export default PanelLeftContract
