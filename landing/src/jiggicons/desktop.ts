// Desktop (desktop) — Jiggicons, https://jiggicons.com
// Part of the paid Jiggicons set: licensed to the key holder, not for redistribution.
import type { JiggiconData } from 'jiggicons'
const desktop: JiggiconData = {
  v: 1,
  id: 'desktop',
  name: 'Desktop',
  category: 'Technology',
  svg: {
    outline: {
      markup:
        '<g fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"><g data-rig-layer="0" style="transform-box:view-box;transform-origin:50% 89.58%"><path d="M12 16.25L12 20.75M8 20.75L16 20.75"/></g><g data-rig-layer="0" style="transform-box:view-box;transform-origin:50% 89.58%"><g data-rig-layer="1" style="transform-box:view-box;transform-origin:50% 67.71%"><path d="M5.25 3.25L18.75 3.25A2.5 2.5 0 0 1 21.25 5.75L21.25 13.75A2.5 2.5 0 0 1 18.75 16.25L5.25 16.25A2.5 2.5 0 0 1 2.75 13.75L2.75 5.75A2.5 2.5 0 0 1 5.25 3.25Z"/></g></g></g>',
      mass: [
        [12, 19.81, 20.27],
        [12, 9.75, 280.93],
      ],
    },
  },
  motion: {
    ms: 1100,
    sound: [
      { m: 'plastic', t: 0.05, v: 0.9, p: 0.9 },
      { m: 'plastic', t: 0.24, v: 0.3, p: 0.8 },
    ],
    outline: [
      [
        -1,
        12,
        21.5,
        {
          r: {
            push: [
              [-7.8, 0.03, 0.15],
              [6.5, 0.15, 0.29],
              [-2.86, 0.29, 0.42],
            ],
            spring: [5.6, 0.36],
          },
          sq: { push: [[0.065, 0, 0.1]], spring: [8, 0.45] },
        },
      ],
      [0, 12, 16.25, { r: { follow: [0, 'r'], spring: [4.2, 0.3], relative: true, gain: 0.6 } }],
    ],
    dir: [-1, 0],
  },
}
export default desktop
