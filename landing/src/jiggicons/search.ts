// Search (search) — Jiggicons, https://jiggicons.com
// Part of the paid Jiggicons set: licensed to the key holder, not for redistribution.
import type { JiggiconData } from 'jiggicons'
const search: JiggiconData = {
  v: 1,
  id: 'search',
  name: 'Search',
  category: 'Interface',
  svg: {
    outline: {
      markup:
        '<g fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"><g data-rig-layer="0" style="transform-box:view-box;transform-origin:42.71% 42.71%"><path d="M15.4 15.4L20.75 20.75"/></g><g data-rig-layer="0" style="transform-box:view-box;transform-origin:42.71% 42.71%"><path d="M3 10.25A7.25 7.25 0 0 1 17.5 10.25A7.25 7.25 0 0 1 3 10.25Z"/></g><g data-rig-layer="0" style="transform-box:view-box;transform-origin:42.71% 42.71%"><path d="M6.15 9.15A4.25 4.25 0 0 1 9.15 6.15"/></g></g>',
      mass: [[10.6, 10.6, 222.59]],
    },
  },
  motion: {
    ms: 1000,
    sound: [
      { m: 'air', t: 0.1, v: 0.35, p: 1.1 },
      { m: 'glass', t: 0.46, v: 0.45, p: 1.25 },
    ],
    outline: [
      [
        -1,
        10.25,
        10.25,
        {
          x: {
            push: [
              [-1.3, 0, 0.2],
              [1.1, 0.18, 0.4],
            ],
            spring: [6.4, 0.5],
          },
          y: { push: [[-1.1, 0.06, 0.3]], spring: [6.4, 0.5] },
          r: {
            push: [
              [-12, 0, 0.2],
              [10, 0.18, 0.4],
            ],
            spring: [6, 0.45],
          },
        },
      ],
    ],
  },
}
export default search
