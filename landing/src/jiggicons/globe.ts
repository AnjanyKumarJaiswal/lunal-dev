// Globe (globe) — Jiggicons, https://jiggicons.com
import type { JiggiconData } from 'jiggicons'
const globe: JiggiconData = {
  v: 1,
  id: 'globe',
  name: 'Globe',
  category: 'Travel',
  svg: {
    outline: {
      markup:
        '<g fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"><g data-rig-layer="0" style="transform-box:view-box;transform-origin:50% 50%"><path d="M2.75 12A9.25 9.25 0 0 1 21.25 12A9.25 9.25 0 0 1 2.75 12Z"/></g><g data-rig-layer="0" style="transform-box:view-box;transform-origin:50% 50%"><g data-rig-layer="1" style="transform-box:view-box;transform-origin:50% 50%"><path d="M7.75 12Q7.75 10.24 8.05 8.6Q8.37 6.81 8.99 5.46Q9.62 4.1 10.44 3.4Q11.19 2.75 12 2.75Q12.81 2.75 13.56 3.4Q14.38 4.1 15.01 5.46Q15.63 6.81 15.95 8.6Q16.25 10.24 16.25 12Q16.25 13.76 15.95 15.4Q15.63 17.19 15.01 18.54Q14.38 19.9 13.56 20.6Q12.81 21.25 12 21.25Q11.19 21.25 10.44 20.6Q9.62 19.9 8.99 18.54Q8.37 17.19 8.05 15.4Q7.75 13.76 7.75 12Z"/></g></g><g data-rig-layer="0" style="transform-box:view-box;transform-origin:50% 50%"><path d="M2.75 12L21.25 12"/></g></g>',
      mass: [
        [12, 12, 343.66],
        [12, 12, 65.82],
      ],
    },
  },
  motion: {
    ms: 1300,
    sound: [{ m: 'air', t: 0.16, v: 0.9, p: 0.9 }],
    outline: [
      [
        -1,
        12,
        12,
        {
          r: {
            push: [
              [-6, 0, 0.1],
              [18, 0.08, 0.32],
            ],
            spring: [3, 0.3],
          },
          sq: { push: [[-0.05, 0.06, 0.26]], spring: [5.5, 0.45] },
        },
      ],
      [
        0,
        12,
        12,
        {
          sq: {
            push: [
              [0.08, 0, 0.1],
              [-0.3, 0.08, 0.34],
            ],
            spring: [4.2, 0.34],
          },
          s: { follow: [1, 'sq'], gain: 0.8 },
        },
      ],
    ],
  },
}
export default globe
