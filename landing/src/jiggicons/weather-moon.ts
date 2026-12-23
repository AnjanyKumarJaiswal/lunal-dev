// Weather moon (weather-moon) — Jiggicons, https://jiggicons.com
import type { JiggiconData } from 'jiggicons'
const weatherMoon: JiggiconData = {
  v: 1,
  id: 'weather-moon',
  name: 'Weather moon',
  category: 'Nature',
  svg: {
    outline: {
      markup:
        '<g fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"><g data-rig-layer="0" style="transform-box:view-box;transform-origin:50% 50%"><path d="M20.72 15.14A9.1 9.1 0 0 1 5.86 18.14A9.1 9.1 0 0 1 8.86 3.28A0.7 0.7 0 0 1 9.77 4.19A7.7 7.7 0 0 0 19.81 14.23A0.7 0.7 0 0 1 20.72 15.14Z"/></g></g>',
      mass: [
        [10.18, 13.82, 189.76],
        [12, 12, 0],
      ],
    },
  },
  motion: {
    ms: 1300,
    sound: [{ m: 'glass', t: 0.2, v: 0.5, p: 1.25 }],
    outline: [
      [
        -1,
        12,
        12,
        {
          r: {
            push: [
              [-16, 0.02, 0.26],
              [11, 0.24, 0.5],
              [-4, 0.5, 0.72],
            ],
            spring: [3.6, 0.38],
          },
          s: { push: [[0.06, 0.04, 0.4]], spring: [4, 0.5] },
        },
      ],
      [0, 12, 12, { r: { follow: [0, 'r'], spring: [2.8, 0.4], relative: true } }],
    ],
  },
}
export default weatherMoon
