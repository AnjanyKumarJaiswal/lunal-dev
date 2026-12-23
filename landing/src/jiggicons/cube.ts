// Cube (cube) — Jiggicons, https://jiggicons.com
import type { JiggiconData } from 'jiggicons'
const cube: JiggiconData = {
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
}
export default cube
