// Folder (folder) — Jiggicons, https://jiggicons.com
import type { JiggiconData } from 'jiggicons'
const folder: JiggiconData = {
  v: 1,
  id: 'folder',
  name: 'Folder',
  category: 'Files & office',
  svg: {
    outline: {
      markup:
        '<g fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"><g data-rig-layer="0" style="transform-box:view-box;transform-origin:50% 83.33%"><path d="M2.75 7A2.25 2.25 0 0 1 5 4.75L8.6 4.75C9.3 4.75 9.9 5 10.4 5.5L11.4 6.5C11.7 6.8 12.1 7 12.6 7L19 7A2.25 2.25 0 0 1 21.25 9.25L21.25 17A2.25 2.25 0 0 1 19 19.25L5 19.25A2.25 2.25 0 0 1 2.75 17Z"/></g></g>',
      mass: [
        [11.62, 12.58, 287.51],
        [12, 12, 0],
      ],
    },
  },
  motion: {
    ms: 1100,
    sound: [
      { m: 'paper', t: 0.05, v: 0.35 },
      { m: 'cardboard', t: 0.29, v: 1 },
    ],
    outline: [
      [
        -1,
        12,
        20,
        {
          y: { push: [[-2.2, 0.02, 0.3]], spring: [6.2, 0.6] },
          sq: {
            push: [
              [-0.05, 0.02, 0.18],
              [0.11, 0.25, 0.36],
            ],
            spring: [6.8, 0.42],
          },
        },
      ],
      [0, 12, 20, { y: { push: [[0.8, 0.3, 0.5]], spring: [5.4, 0.36] }, sq: { push: [[0.07, 0.3, 0.5]], spring: [5.4, 0.36] } }],
    ],
    dir: [0, 1],
  },
}
export default folder
