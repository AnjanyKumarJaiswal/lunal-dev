'use client'
// Arrow clockwise (arrow-clockwise) — Jiggicons, https://jiggicons.com
// Part of the paid Jiggicons set: licensed to the key holder, not for redistribution.
import { createJiggicon } from 'jiggicons-react'

export const ArrowClockwise = createJiggicon({
  v: 1,
  id: 'arrow-clockwise',
  name: 'Arrow clockwise',
  category: 'Arrows & navigation',
  svg: {
    outline: {
      markup:
        '<g fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"><g data-rig-layer="0" style="transform-box:view-box;transform-origin:50% 51.04%"><path d="M20.25 12.25A8.25 8.25 0 0 1 9.87 20.23A8.25 8.25 0 0 1 4.85 8.14A8.25 8.25 0 0 1 17.83 6.42M14.58 6.42L17.23 6.42A0.6 0.6 0 0 0 17.83 5.82L17.83 3.17"/></g></g>',
      mass: [[11.73, 11.83, 78.07]],
    },
    solid: {
      markup:
        '<g data-rig-layer="0" style="transform-box:view-box;transform-origin:50% 51.04%"><path fill="currentColor" fill-rule="evenodd" d="M15.59 5.67L14.58 5.67A0.75 0.75 0 0 0 14.58 7.17L17.23 7.17Q17.41 7.17 17.58 7.13A0.75 0.75 0 0 0 18.54 6.17Q18.58 6 18.58 5.82L18.58 3.17A0.75 0.75 0 0 0 17.08 3.17L17.08 4.83Q17 4.77 16.91 4.71A8.97 8.97 0 0 0 6.81 4.91A8.98 8.98 0 0 0 3.1 13.59A8.98 8.98 0 0 0 11.52 21.24A8.97 8.97 0 0 0 20.17 16.02A8.97 8.97 0 0 0 21 12.25A0.75 0.75 0 0 0 19.5 12.25A7.49 7.49 0 0 1 10.06 19.5A7.49 7.49 0 0 1 5.5 8.51A7.48 7.48 0 0 1 15.59 5.67Z"/></g>',
      mass: [[11.73, 11.83, 78.07]],
    },
  },
  motion: {
    ms: 1200,
    sound: [
      { m: 'air', t: 0.18, v: 0.6 },
      { m: 'tick', t: 0.59, v: 0.45 },
    ],
    outline: [[-1, 12, 12.25, { r: { push: [[-14, 0, 0.1]], turn: [[360, 0.06, 0.56]], spring: [3.4, 0.6] } }]],
    dir: [1, 0],
  },
})
export default ArrowClockwise
