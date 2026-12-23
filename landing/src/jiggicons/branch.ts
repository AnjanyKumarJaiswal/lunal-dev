// Branch (branch) — Jiggicons, https://jiggicons.com
// Part of the paid Jiggicons set: licensed to the key holder, not for redistribution.
import type { JiggiconData } from 'jiggicons'
const branch: JiggiconData = {
  v: 1,
  id: 'branch',
  name: 'Branch',
  category: 'Technology',
  svg: {
    outline: {
      markup:
        '<g fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"><g data-rig-layer="0" style="transform-box:view-box;transform-origin:25% 91.67%"><path d="M6 7.75L6 16.25"/></g><g data-rig-layer="1" style="transform-box:view-box;transform-origin:25% 67.71%"><path d="M18 7.75L18 8.25A4 4 0 0 1 14 12.25L10 12.25A4 4 0 0 0 6 16.25"/></g><g data-rig-layer="0" style="transform-box:view-box;transform-origin:25% 91.67%"><path d="M3.5 5.25A2.5 2.5 0 0 1 8.5 5.25A2.5 2.5 0 0 1 3.5 5.25Z"/></g><g data-rig-layer="0" style="transform-box:view-box;transform-origin:25% 91.67%"><path d="M3.5 18.75A2.5 2.5 0 0 1 8.5 18.75A2.5 2.5 0 0 1 3.5 18.75Z"/></g><g data-rig-layer="1" style="transform-box:view-box;transform-origin:25% 67.71%"><path d="M15.5 5.25A2.5 2.5 0 0 1 18 2.75A2.5 2.5 0 0 1 20.5 5.25A2.5 2.5 0 0 1 18 7.75A2.5 2.5 0 0 1 15.5 5.25Z"/></g></g>',
      mass: [
        [6, 12, 80.87],
        [15.36, 8.35, 60.56],
      ],
    },
  },
  motion: {
    ms: 1000,
    sound: [{ m: 'tick', t: 0.19, v: 0.85, p: 1.05 }],
    outline: [
      [-1, 6, 22, { sq: { push: [[0.05, 0.08, 0.2]], spring: [7.5, 0.42] } }],
      [
        -1,
        6,
        16.25,
        {
          r: {
            push: [
              [5, 0.02, 0.12],
              [-4, 0.11, 0.29],
            ],
            spring: [5.5, 0.38],
          },
          s: {
            push: [
              [-0.16, 0.02, 0.12],
              [0.12, 0.11, 0.27],
            ],
            spring: [7.2, 0.4],
          },
        },
      ],
    ],
  },
}
export default branch
