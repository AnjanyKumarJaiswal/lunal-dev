// Window console (window-console) — Jiggicons, https://jiggicons.com
// Part of the paid Jiggicons set: licensed to the key holder, not for redistribution.
import type { JiggiconData } from 'jiggicons'
const windowConsole: JiggiconData = {
  v: 1,
  id: 'window-console',
  name: 'Window console',
  category: 'Technology',
  svg: {
    outline: {
      markup:
        '<g fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"><g data-rig-layer="0" style="transform-box:view-box;transform-origin:50% 84.38%"><path d="M5.75 3.75L18.25 3.75A3 3 0 0 1 21.25 6.75L21.25 17.25A3 3 0 0 1 18.25 20.25L5.75 20.25A3 3 0 0 1 2.75 17.25L2.75 6.75A3 3 0 0 1 5.75 3.75Z"/></g><g data-rig-layer="0" style="transform-box:view-box;transform-origin:50% 84.38%"><path d="M2.75 7.75L21.25 7.75"/></g><g data-rig-layer="0" style="transform-box:view-box;transform-origin:50% 84.38%"><g data-rig-layer="1" style="transform-box:view-box;transform-origin:35.42% 58.33%"><path d="M7 11.25L9.52 13.56A0.6 0.6 0 0 1 9.52 14.44L7 16.75"/></g></g><g data-rig-layer="0" style="transform-box:view-box;transform-origin:50% 84.38%"><g data-rig-layer="2" style="transform-box:view-box;transform-origin:60.42% 69.79%"><path d="M12.25 16.75L16.75 16.75"/></g></g></g>',
      mass: [
        [12, 11.67, 377.44],
        [8.25, 14, 13.5],
        [14.5, 16.75, 8.51],
      ],
    },
  },
  motion: {
    ms: 1150,
    sound: [
      { m: 'plastic', t: 0.08, v: 0.6, p: 1.25 },
      { m: 'plastic', t: 0.2, v: 0.45, p: 1.3 },
      { m: 'plastic', t: 0.32, v: 0.4, p: 1.2 },
    ],
    outline: [
      [
        -1,
        12,
        20.25,
        {
          sq: {
            push: [
              [0.025, 0.05, 0.12],
              [0.02, 0.17, 0.24],
              [0.02, 0.29, 0.36],
            ],
            spring: [9, 0.5],
          },
        },
      ],
      [0, 8.5, 14, { x: { push: [[0.9, 0.02, 0.14]], spring: [10, 0.5] } }],
      [
        0,
        14.5,
        16.75,
        {
          x: {
            hold: [
              [0.8, 0.06, 0.62, 0.05],
              [0.8, 0.18, 0.62, 0.05],
              [0.8, 0.3, 0.62, 0.05],
            ],
            spring: [12, 0.6],
          },
          o: {
            push: [
              [-0.9, 0.7, 0.8],
              [-0.9, 0.88, 0.98],
            ],
            spring: [14, 0.8],
          },
        },
      ],
    ],
    solid: [
      [
        -1,
        12,
        20.25,
        {
          y: {
            push: [
              [0.6, 0.05, 0.12],
              [0.5, 0.17, 0.24],
              [0.45, 0.29, 0.36],
            ],
            spring: [10, 0.5],
          },
          sq: {
            push: [
              [0.025, 0.05, 0.12],
              [0.02, 0.17, 0.24],
              [0.02, 0.29, 0.36],
            ],
            spring: [9, 0.5],
          },
        },
      ],
      [0, 8.5, 14, { x: { push: [[0.9, 0.02, 0.14]], spring: [10, 0.5] } }],
      [
        0,
        14.5,
        16.75,
        {
          x: {
            hold: [
              [0.8, 0.06, 0.62, 0.05],
              [0.8, 0.18, 0.62, 0.05],
              [0.8, 0.3, 0.62, 0.05],
            ],
            spring: [12, 0.6],
          },
          o: {
            push: [
              [-0.9, 0.7, 0.8],
              [-0.9, 0.88, 0.98],
            ],
            spring: [14, 0.8],
          },
        },
      ],
    ],
  },
}
export default windowConsole
