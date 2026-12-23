// People (people) — Jiggicons, https://jiggicons.com
// Part of the paid Jiggicons set: licensed to the key holder, not for redistribution.
import type { JiggiconData } from 'jiggicons'
const people: JiggiconData = {
  v: 1,
  id: 'people',
  name: 'People',
  category: 'People & health',
  svg: {
    outline: {
      markup:
        '<g fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"><g data-rig-layer="3" style="transform-box:view-box;transform-origin:70.83% 78.13%"><path d="M12.93 13.57Q13.38 13.87 13.77 14.23Q13.93 14.39 14.09 14.55Q14.1 14.53 14.11 14.51Q14.3 14.18 14.54 13.9Q14.78 13.63 15.06 13.41Q15.34 13.2 15.64 13.05Q16.28 12.75 17 12.75Q17.72 12.75 18.36 13.05Q18.66 13.2 18.94 13.41Q19.22 13.63 19.46 13.9Q19.7 14.18 19.89 14.51Q20.08 14.86 20.22 15.24Q20.35 15.64 20.43 16.07Q20.5 16.52 20.5 17A0.99 0.99 0 0 1 19.5 18L15.86 18Q16 18.73 16 19.5L19.5 19.5A2.49 2.49 0 0 0 22 17Q22 16.4 21.91 15.83Q21.81 15.27 21.63 14.75Q21.45 14.23 21.19 13.77Q20.93 13.31 20.59 12.92Q20.26 12.53 19.86 12.22Q19.45 11.91 19 11.7Q18.54 11.48 18.04 11.36A4.71 4.71 0 0 0 15.96 11.36Q15.46 11.48 15 11.7Q14.55 11.91 14.14 12.22Q13.74 12.53 13.41 12.92Q13.15 13.22 12.93 13.57Z" fill="currentColor" stroke="none" fill-rule="evenodd"/></g><g data-rig-layer="4" style="transform-box:view-box;transform-origin:70.83% 26.04%"><path d="M14.25 6.25A2.75 2.75 0 0 1 19.75 6.25A2.75 2.75 0 0 1 14.25 6.25Z"/></g><g data-rig-layer="1" style="transform-box:view-box;transform-origin:35.42% 88.54%"><path d="M2.75 19.5C2.75 16.2 5.3 14 8.5 14C11.7 14 14.25 16.2 14.25 19.5A1.75 1.75 0 0 1 12.5 21.25L4.5 21.25A1.75 1.75 0 0 1 2.75 19.5Z"/></g><g data-rig-layer="2" style="transform-box:view-box;transform-origin:35.42% 33.33%"><path d="M5.5 8A3 3 0 0 1 11.5 8A3 3 0 0 1 5.5 8Z"/></g></g>',
      mass: [
        [12, 12, 0],
        [8.5, 18.05, 94.45],
        [8.5, 8, 44.18],
        [17, 15.74, 67.93],
        [17, 6.25, 38.48],
      ],
    },
  },
  motion: {
    ms: 1100,
    sound: [
      { m: 'cloth', t: 0.3, v: 0.9, p: 0.95 },
      { m: 'cloth', t: 0.41, v: 0.45, p: 1.1 },
    ],
    outline: [
      [-1, 12, 21.25, {}],
      [
        -1,
        8.5,
        21.25,
        {
          y: { push: [[-1.15, 0.02, 0.28]], spring: [6.2, 0.6] },
          sq: {
            push: [
              [0.05, 0, 0.1],
              [-0.09, 0.07, 0.24],
              [0.11, 0.24, 0.35000000000000003],
            ],
            spring: [6.8, 0.42],
          },
        },
      ],
      [-1, 8.5, 8, { y: { follow: [1, 'y'], spring: [6.4, 0.42], gain: 1.7 } }],
      [
        -1,
        17,
        18.75,
        {
          y: { push: [[-1.5, 0.11, 0.37]], spring: [6.2, 0.6] },
          sq: {
            push: [
              [-0.045, 0.11, 0.25],
              [0.09, 0.33, 0.43],
            ],
            spring: [6.8, 0.42],
          },
        },
      ],
      [-1, 17, 6.25, { y: { follow: [3, 'y'], spring: [6.4, 0.42], gain: 1.1 } }],
    ],
  },
}
export default people
