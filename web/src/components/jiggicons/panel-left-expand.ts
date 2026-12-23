'use client'
// Panel left expand (panel-left-expand) — Jiggicons, https://jiggicons.com
// Part of the paid Jiggicons set: licensed to the key holder, not for redistribution.
import { createJiggicon } from 'jiggicons-react'

export const PanelLeftExpand = createJiggicon({
  v: 1,
  id: 'panel-left-expand',
  name: 'Panel left expand',
  category: 'Interface',
  svg: {
    outline: {
      markup:
        '<g fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"><g data-rig-layer="0" style="transform-box:view-box;transform-origin:50% 50%"><path d="M5.75 4.25L18.25 4.25A3 3 0 0 1 21.25 7.25L21.25 16.75A3 3 0 0 1 18.25 19.75L5.75 19.75A3 3 0 0 1 2.75 16.75L2.75 7.25A3 3 0 0 1 5.75 4.25Z"/></g><g data-rig-layer="2" style="transform-box:view-box;transform-origin:38.54% 50%"><path d="M9.25 4.25L9.25 19.75"/></g><g data-rig-layer="1" style="transform-box:view-box;transform-origin:75% 50%"><path d="M12.5 12L18 12M15.5 14.5L17.72 12.28A0.4 0.4 0 0 0 17.72 11.72L15.5 9.5"/></g></g>',
      mass: [
        [12, 12, 327.93],
        [15.72, 12, 19.22],
        [9.25, 12, 25.01],
        [12, 12, 0],
        [12, 12, 0],
      ],
    },
    solid: {
      markup:
        '<g data-rig-layer="4" style="transform-box:view-box;transform-origin:91.67% 50%"><path fill="currentColor" fill-rule="evenodd" d="M9.75 19.25L9.75 4.75A1.24 1.24 0 0 1 11 3.5L18.25 3.5A3.74 3.74 0 0 1 22 7.25L22 16.75A3.74 3.74 0 0 1 18.25 20.5L11 20.5A1.24 1.24 0 0 1 9.75 19.25ZM14.97 13.97L16.19 12.75L12.5 12.75A0.75 0.75 0 0 1 12.5 11.25L16.19 11.25L14.97 10.03A0.75 0.75 0 0 1 16.03 8.97L18.25 11.19Q18.33 11.27 18.39 11.36A0.75 0.75 0 0 1 18.39 12.64Q18.33 12.73 18.25 12.81L16.03 15.03A0.75 0.75 0 0 1 14.97 13.97Z"/></g><g data-rig-layer="3" style="transform-box:view-box;transform-origin:8.33% 50%"><path fill="currentColor" fill-rule="evenodd" d="M5.38 3.5L7.5 3.5A1.24 1.24 0 0 1 8.75 4.75L8.75 19.25A1.24 1.24 0 0 1 7.5 20.5L5.38 20.5A3.37 3.37 0 0 1 2 17.13L2 6.88A3.37 3.37 0 0 1 5.38 3.5Z"/></g>',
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
      { m: 'blip', t: 0.29, v: 0.85, p: 1.02 },
    ],
    outline: [
      [-1, 12, 12, {}],
      [
        -1,
        18,
        12,
        {
          x: {
            push: [
              [-0.5, 0, 0.1],
              [1.6, 0.08, 0.3],
            ],
            spring: [7, 0.5],
          },
          sq: { push: [[0.14, 0.09, 0.24]], spring: [8, 0.45] },
        },
      ],
      [-1, 9.25, 12, { x: { push: [[1.8, 0.11, 0.35]], spring: [6.2, 0.5] } }],
      [-1, 2, 12, { sq: { push: [[0.1333, 0.11, 0.35]], spring: [6.2, 0.5] }, s: { push: [[0.1333, 0.11, 0.35]], spring: [6.2, 0.5] } }],
      [-1, 22, 12, { sq: { push: [[-0.0735, 0.11, 0.35]], spring: [6.2, 0.5] }, s: { push: [[-0.0735, 0.11, 0.35]], spring: [6.2, 0.5] } }],
    ],
    dir: [1, 0],
  },
})
export default PanelLeftExpand
