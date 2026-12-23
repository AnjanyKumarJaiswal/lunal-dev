// Panel right contract (panel-right-contract) — Jiggicons, https://jiggicons.com
// Part of the paid Jiggicons set: licensed to the key holder, not for redistribution.
import type { JiggiconData } from 'jiggicons'
const panelRightContract: JiggiconData = {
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
}
export default panelRightContract
