// Chat empty (chat-empty) — Jiggicons, https://jiggicons.com
// Part of the paid Jiggicons set: licensed to the key holder, not for redistribution.
import type { JiggiconData } from 'jiggicons'
const chatEmpty: JiggiconData = {
  v: 1,
  id: 'chat-empty',
  name: 'Chat empty',
  category: 'Communication',
  svg: {
    outline: {
      markup:
        '<g fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"><g data-rig-layer="0" style="transform-box:view-box;transform-origin:13.54% 86.46%"><path d="M5.24 15.24A8.5 8.5 0 0 1 10.98 2.94A8.5 8.5 0 0 1 21.23 11.85A8.5 8.5 0 0 1 9.84 19.24L4.65 20.43Q3.25 20.75 3.74 19.4Z"/></g></g>',
      mass: [
        [12.28, 11.75, 286.92],
        [12, 12, 0],
      ],
    },
  },
  motion: {
    ms: 1000,
    sound: [{ m: 'bubble', t: 0.13, v: 1 }],
    outline: [
      [
        -1,
        3.25,
        20.75,
        {
          r: {
            push: [
              [-4.6, 0.02, 0.12],
              [3.5, 0.12, 0.26],
            ],
            spring: [5.5, 0.4],
          },
          sq: {
            push: [
              [0.06, 0.2, 0.3],
              [-0.05, 0.3, 0.4],
              [0.03, 0.4, 0.5],
            ],
            spring: [8, 0.35],
          },
          s: {
            push: [
              [-0.07, 0, 0.08],
              [0.12, 0.06, 0.2],
            ],
            spring: [7, 0.4],
          },
        },
      ],
      [
        -1,
        3.25,
        20.75,
        {
          s: {
            push: [
              [-0.05, 0.03, 0.11],
              [0.09, 0.09, 0.23],
            ],
            spring: [6.5, 0.4],
          },
        },
      ],
    ],
  },
}
export default chatEmpty
