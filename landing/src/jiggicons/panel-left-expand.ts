// Panel left expand (panel-left-expand) — Jiggicons, https://jiggicons.com
// Part of the paid Jiggicons set: licensed to the key holder, not for redistribution.
import type { JiggiconData } from 'jiggicons'
const panelLeftExpand: JiggiconData = {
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
}
export default panelLeftExpand
