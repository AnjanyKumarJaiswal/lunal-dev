'use client'
// Panel right contract (panel-right-contract) — Jiggicons, https://jiggicons.com
// Part of the paid Jiggicons set: licensed to the key holder, not for redistribution.
import { createJiggicon } from 'jiggicons-react'

export const PanelRightContract = createJiggicon({
  v: 1,
  id: 'panel-right-contract',
  name: 'Panel right contract',
  category: 'Interface',
  svg: {
    outline: {
      markup:
        '<g fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"><g data-rig-layer="0" style="transform-box:view-box;transform-origin:50% 50%"><path d="M5.75 4.25L18.25 4.25A3 3 0 0 1 21.25 7.25L21.25 16.75A3 3 0 0 1 18.25 19.75L5.75 19.75A3 3 0 0 1 2.75 16.75L2.75 7.25A3 3 0 0 1 5.75 4.25Z"/></g><g data-rig-layer="2" style="transform-box:view-box;transform-origin:50% 50%"><path d="M14.75 4.25L14.75 19.75"/></g><g data-rig-layer="1" style="transform-box:view-box;transform-origin:47.92% 50%"><path d="M6 12L11.5 12M9 14.5L11.22 12.28A0.4 0.4 0 0 0 11.22 11.72L9 9.5"/></g></g>',
      mass: [
        [12, 12, 327.93],
        [9.22, 12, 19.22],
        [14.75, 12, 25.01],
        [12, 12, 0],
        [12, 12, 0],
      ],
    },
    solid: {
      markup:
        '<g data-rig-layer="4" style="transform-box:view-box;transform-origin:8.33% 50%"><path fill="currentColor" fill-rule="evenodd" d="M14.16 4.29Q14.25 4.51 14.25 4.75L14.25 19.25A1.24 1.24 0 0 1 13 20.5L5.75 20.5A3.74 3.74 0 0 1 2 16.75L2 7.25A3.74 3.74 0 0 1 5.75 3.5L13 3.5A1.24 1.24 0 0 1 14.16 4.29ZM8.47 13.97L9.69 12.75L6 12.75A0.75 0.75 0 0 1 6 11.25L9.69 11.25L8.47 10.03A0.75 0.75 0 0 1 8.47 8.97A0.75 0.75 0 0 1 9.53 8.97L11.75 11.19Q11.83 11.27 11.89 11.36A0.75 0.75 0 0 1 11.89 12.64Q11.83 12.73 11.75 12.81L9.53 15.03A0.75 0.75 0 0 1 8.25 14.5A0.75 0.75 0 0 1 8.47 13.97Z"/></g><g data-rig-layer="3" style="transform-box:view-box;transform-origin:91.67% 50%"><path fill="currentColor" fill-rule="evenodd" d="M16.5 3.5L18.63 3.5A3.37 3.37 0 0 1 22 6.88L22 17.13A3.37 3.37 0 0 1 18.63 20.5L16.5 20.5A1.24 1.24 0 0 1 15.25 19.25L15.25 4.75A1.24 1.24 0 0 1 16.5 3.5Z"/></g>',
      mass: [
        [12, 12, 0],
        [12, 12, 0],
        [12, 12, 0],
        [18.53, 12, 109.19],
        [8.26, 12, 201.54],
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
        11.5,
        12,
        {
          x: {
            push: [
              [-0.5, 0, 0.1],
              [2.1, 0.08, 0.3],
            ],
            spring: [7, 0.5],
          },
          sq: { push: [[0.14, 0.09, 0.24]], spring: [8, 0.45] },
        },
      ],
      [-1, 12, 12, { x: { push: [[2, 0.09, 0.31]], spring: [7, 0.5] } }],
      [-1, 22, 12, { sq: { push: [[-0.1481, 0.09, 0.31]], spring: [7, 0.5] }, s: { push: [[-0.1481, 0.09, 0.31]], spring: [7, 0.5] } }],
      [-1, 2, 12, { sq: { push: [[0.0816, 0.09, 0.31]], spring: [7, 0.5] }, s: { push: [[0.0816, 0.09, 0.31]], spring: [7, 0.5] } }],
    ],
    dir: [1, 0],
  },
})
export default PanelRightContract
