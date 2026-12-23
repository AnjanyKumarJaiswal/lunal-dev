'use client'
// Panel right expand (panel-right-expand) — Jiggicons, https://jiggicons.com
// Part of the paid Jiggicons set: licensed to the key holder, not for redistribution.
import { createJiggicon } from 'jiggicons-react'

export const PanelRightExpand = createJiggicon({
  v: 1,
  id: 'panel-right-expand',
  name: 'Panel right expand',
  category: 'Interface',
  svg: {
    outline: {
      markup:
        '<g fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"><g data-rig-layer="0" style="transform-box:view-box;transform-origin:50% 50%"><path d="M5.75 4.25L18.25 4.25A3 3 0 0 1 21.25 7.25L21.25 16.75A3 3 0 0 1 18.25 19.75L5.75 19.75A3 3 0 0 1 2.75 16.75L2.75 7.25A3 3 0 0 1 5.75 4.25Z"/></g><g data-rig-layer="2" style="transform-box:view-box;transform-origin:50% 50%"><path d="M14.75 4.25L14.75 19.75"/></g><g data-rig-layer="1" style="transform-box:view-box;transform-origin:25% 50%"><path d="M11.5 12L6 12M8.5 9.5L6.28 11.72A0.4 0.4 0 0 0 6.28 12.28L8.5 14.5"/></g></g>',
      mass: [
        [12, 12, 327.93],
        [8.28, 12, 19.22],
        [14.75, 12, 25.01],
        [12, 12, 0],
        [12, 12, 0],
      ],
    },
    solid: {
      markup:
        '<g data-rig-layer="4" style="transform-box:view-box;transform-origin:8.33% 50%"><path fill="currentColor" fill-rule="evenodd" d="M14.16 4.29Q14.25 4.51 14.25 4.75L14.25 19.25A1.24 1.24 0 0 1 13 20.5L5.75 20.5A3.74 3.74 0 0 1 2 16.75L2 7.25A3.74 3.74 0 0 1 5.75 3.5L13 3.5A1.24 1.24 0 0 1 14.16 4.29ZM9.03 10.03L7.81 11.25L11.5 11.25A0.75 0.75 0 0 1 11.5 12.75L7.81 12.75L9.03 13.97A0.75 0.75 0 0 1 7.97 15.03L5.75 12.81Q5.67 12.73 5.61 12.64A0.75 0.75 0 0 1 5.61 11.36Q5.67 11.27 5.75 11.19L7.97 8.97A0.75 0.75 0 0 1 9.03 10.03Z"/></g><g data-rig-layer="3" style="transform-box:view-box;transform-origin:91.67% 50%"><path fill="currentColor" fill-rule="evenodd" d="M16.5 3.5L18.63 3.5A3.37 3.37 0 0 1 22 6.88L22 17.13A3.37 3.37 0 0 1 18.63 20.5L16.5 20.5A1.24 1.24 0 0 1 15.25 19.25L15.25 4.75A1.24 1.24 0 0 1 16.5 3.5Z"/></g>',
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
      { m: 'blip', t: 0.29, v: 0.85, p: 1.02 },
    ],
    outline: [
      [-1, 12, 12, {}],
      [
        -1,
        6,
        12,
        {
          x: {
            push: [
              [0.5, 0, 0.1],
              [-1.6, 0.08, 0.3],
            ],
            spring: [7, 0.5],
          },
          sq: { push: [[0.14, 0.09, 0.24]], spring: [8, 0.45] },
        },
      ],
      [-1, 12, 12, { x: { push: [[-1.8, 0.11, 0.35]], spring: [6.2, 0.5] } }],
      [-1, 22, 12, { sq: { push: [[0.1333, 0.11, 0.35]], spring: [6.2, 0.5] }, s: { push: [[0.1333, 0.11, 0.35]], spring: [6.2, 0.5] } }],
      [-1, 2, 12, { sq: { push: [[-0.0735, 0.11, 0.35]], spring: [6.2, 0.5] }, s: { push: [[-0.0735, 0.11, 0.35]], spring: [6.2, 0.5] } }],
    ],
    dir: [-1, 0],
  },
})
export default PanelRightExpand
