// Dismiss (dismiss) — Jiggicons, https://jiggicons.com
// Part of the paid Jiggicons set: licensed to the key holder, not for redistribution.
import type { JiggiconData } from 'jiggicons'
const dismiss: JiggiconData = {
  v: 1,
  id: 'dismiss',
  name: 'Dismiss',
  category: 'Interface',
  svg: {
    outline: {
      markup:
        '<g fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"><g data-rig-layer="0" style="transform-box:view-box;transform-origin:50% 50%"><path d="M4.25 4.25L19.75 19.75M19.75 4.25L4.25 19.75"/></g></g>',
      mass: [
        [12, 12, 67.04],
        [12, 12, 0],
      ],
    },
  },
  motion: {
    ms: 900,
    sound: [{ m: 'plastic', t: 0.06, v: 0.85, p: 1.1 }],
    outline: [
      [
        -1,
        12,
        12,
        {
          r: {
            push: [
              [9, 0.08, 0.18],
              [-6, 0.18, 0.28],
              [2.5, 0.28, 0.38],
            ],
            spring: [8, 0.45],
          },
          s: {
            push: [
              [-0.22, 0, 0.1],
              [0.12, 0.09, 0.24],
            ],
            spring: [8.5, 0.4],
          },
        },
      ],
      [0, 12, 12, { r: { follow: [0, 'r'], gain: 1.6, spring: [5, 0.34], relative: true } }],
    ],
  },
}
export default dismiss
