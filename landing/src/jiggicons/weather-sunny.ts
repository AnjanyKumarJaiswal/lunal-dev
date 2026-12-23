// Weather sunny (weather-sunny) — Jiggicons, https://jiggicons.com
// Part of the paid Jiggicons set: licensed to the key holder, not for redistribution.
import type { JiggiconData } from 'jiggicons'
const weatherSunny: JiggiconData = {
  v: 1,
  id: 'weather-sunny',
  name: 'Weather sunny',
  category: 'Nature',
  svg: {
    outline: {
      markup:
        '<g fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"><g data-rig-layer="2" style="transform-box:view-box;transform-origin:50% 50%"><path d="M12 4.25L12 2.75M17.48 6.52L18.54 5.46M19.75 12L21.25 12M17.48 17.48L18.54 18.54M12 19.75L12 21.25M6.52 17.48L5.46 18.54M4.25 12L2.75 12M6.52 6.52L5.46 5.46"/></g><g data-rig-layer="1" style="transform-box:view-box;transform-origin:50% 50%"><path d="M7.25 12A4.75 4.75 0 0 1 16.75 12A4.75 4.75 0 0 1 7.25 12Z"/></g></g>',
      mass: [
        [12, 12, 0],
        [12, 12, 95.03],
        [12, 12, 32.09],
      ],
    },
  },
  motion: {
    ms: 1200,
    sound: [{ m: 'glass', t: 0.18, v: 0.7, p: 1.3 }],
    outline: [
      [-1, 12, 12, {}],
      [
        -1,
        12,
        12,
        {
          s: {
            push: [
              [-0.06, 0, 0.08],
              [0.14, 0.06, 0.3],
            ],
            spring: [6, 0.4],
          },
        },
      ],
      [
        -1,
        12,
        12,
        {
          r: { push: [[-6, 0, 0.1]], turn: [[45, 0.06, 0.6]], spring: [3.6, 0.6] },
          s: {
            push: [
              [-0.1, 0, 0.1],
              [0.16, 0.08, 0.34],
            ],
            spring: [6.5, 0.42],
          },
        },
      ],
    ],
  },
}
export default weatherSunny
