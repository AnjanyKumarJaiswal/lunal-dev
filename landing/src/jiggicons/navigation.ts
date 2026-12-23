// Navigation (navigation) — Jiggicons, https://jiggicons.com
// Part of the paid Jiggicons set: licensed to the key holder, not for redistribution.
import type { JiggiconData } from 'jiggicons'
const navigation: JiggiconData = {
  v: 1,
  id: 'navigation',
  name: 'Navigation',
  category: 'Arrows & navigation',
  svg: {
    outline: {
      markup:
        '<g fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"><g data-rig-layer="1" style="transform-box:view-box;transform-origin:15.63% 25%"><path d="M3.75 6L20.25 6"/></g><g data-rig-layer="2" style="transform-box:view-box;transform-origin:15.63% 50%"><path d="M3.75 12L20.25 12"/></g><g data-rig-layer="3" style="transform-box:view-box;transform-origin:15.63% 75%"><path d="M3.75 18L20.25 18"/></g></g>',
      mass: [
        [12, 12, 0],
        [12, 6, 26.51],
        [12, 12, 26.51],
        [12, 18, 26.51],
      ],
    },
  },
  motion: {
    ms: 1000,
    sound: [{ m: 'plastic', t: 0.2, v: 0.75, p: 1.1 }],
    outline: [
      [-1, 12, 12, {}],
      [
        -1,
        3.75,
        6,
        {
          x: {
            push: [
              [-0.5, 0.02, 0.1],
              [1.7, 0.09, 0.3],
            ],
            spring: [7.2, 0.5],
          },
        },
      ],
      [
        -1,
        3.75,
        12,
        {
          x: {
            push: [
              [-0.5, 0.08, 0.16],
              [1.7, 0.15, 0.36],
            ],
            spring: [7.2, 0.5],
          },
        },
      ],
      [
        -1,
        3.75,
        18,
        {
          x: {
            push: [
              [-0.5, 0.14, 0.22],
              [1.7, 0.21, 0.42],
            ],
            spring: [7.2, 0.5],
          },
        },
      ],
    ],
    dir: [1, 0],
  },
}
export default navigation
