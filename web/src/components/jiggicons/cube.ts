'use client'
// Cube (cube) — Jiggicons, https://jiggicons.com
import { createJiggicon } from 'jiggicons-react'

export const Cube = createJiggicon({
  v: 1,
  id: 'cube',
  name: 'Cube',
  category: 'Art & design',
  svg: {
    outline: {
      markup:
        '<g fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"><g data-rig-layer="0" style="transform-box:view-box;transform-origin:50% 91.67%"><path d="M11.13 3A1.75 1.75 0 0 1 12.87 3L19.35 6.74A1.75 1.75 0 0 1 20.23 8.26L20.23 15.74A1.75 1.75 0 0 1 19.35 17.26L12.87 21A1.75 1.75 0 0 1 11.13 21L4.65 17.26A1.75 1.75 0 0 1 3.77 15.74L3.77 8.26A1.75 1.75 0 0 1 4.65 6.74Z"/></g><g data-rig-layer="0" style="transform-box:view-box;transform-origin:50% 91.67%"><path d="M4.03 7.4L11.7 11.83A0.6 0.6 0 0 0 12.3 11.83L19.97 7.4M12 12L12 21.2"/></g></g>',
      mass: [[12, 12, 320.32]],
    },
    solid: {
      markup:
        '<g data-rig-layer="0" style="transform-box:view-box;transform-origin:50% 91.67%"><path fill="currentColor" fill-rule="evenodd" d="M3.06 9.39Q3.02 9.55 3.02 9.73L3.02 15.74A2.49 2.49 0 0 0 4.27 17.9L9.47 20.91A1.35 1.35 0 0 0 11.5 19.74L11.5 13.41A1.94 1.94 0 0 0 10.53 11.72L5.05 8.56A1.35 1.35 0 0 0 3.06 9.39Z"/></g><g data-rig-layer="0" style="transform-box:view-box;transform-origin:50% 91.67%"><path fill="currentColor" fill-rule="evenodd" d="M20.9 16.38Q20.98 16.06 20.98 15.74L20.98 9.73A1.35 1.35 0 0 0 18.95 8.56L13.47 11.72A1.94 1.94 0 0 0 12.5 13.41L12.5 19.74A1.35 1.35 0 0 0 14.53 20.91L19.73 17.9A2.49 2.49 0 0 0 20.9 16.38Z"/></g><g data-rig-layer="0" style="transform-box:view-box;transform-origin:50% 91.67%"><path fill="currentColor" fill-rule="evenodd" d="M11.34 2.11Q11.03 2.19 10.75 2.36L5.54 5.36A1.35 1.35 0 0 0 5.54 7.7L11.02 10.86A1.94 1.94 0 0 0 12.98 10.86L18.46 7.7A1.35 1.35 0 0 0 18.46 5.36L13.25 2.36A2.49 2.49 0 0 0 11.34 2.11Z"/></g>',
      mass: [[12, 12, 240]],
    },
  },
  motion: {
    ms: 1100,
    sound: [{ m: 'wood', t: 0.3, v: 1, p: 0.85 }],
    outline: [
      [
        -1,
        12,
        22,
        {
          y: { push: [[-2, 0.02, 0.3]], spring: [6.2, 0.6] },
          r: {
            push: [
              [-3, 0.02, 0.2],
              [2, 0.22, 0.36],
            ],
            spring: [5.5, 0.4],
          },
          sq: {
            push: [
              [-0.05, 0.02, 0.18],
              [0.11, 0.26, 0.37],
            ],
            spring: [6.8, 0.42],
          },
        },
      ],
    ],
    dir: [0, 1],
  },
})
export default Cube
