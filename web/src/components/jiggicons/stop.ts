'use client'
// Stop (stop) — Jiggicons, https://jiggicons.com
// Part of the paid Jiggicons set: licensed to the key holder, not for redistribution.
import { createJiggicon } from 'jiggicons-react'

export const Stop = createJiggicon({
  v: 1,
  id: 'stop',
  name: 'Stop',
  category: 'Interface',
  svg: {
    outline: {
      markup:
        '<g fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"><g data-rig-layer="0" style="transform-box:view-box;transform-origin:50% 50%"><path d="M7.25 3.75L16.75 3.75A3.5 3.5 0 0 1 20.25 7.25L20.25 16.75A3.5 3.5 0 0 1 16.75 20.25L7.25 20.25A3.5 3.5 0 0 1 3.75 16.75L3.75 7.25A3.5 3.5 0 0 1 7.25 3.75Z"/></g></g>',
      mass: [
        [12, 12, 308.49],
        [12, 12, 0],
      ],
    },
    solid: {
      markup:
        '<g data-rig-layer="0" style="transform-box:view-box;transform-origin:50% 50%"><path fill="currentColor" fill-rule="evenodd" d="M16.75 3L7.25 3A4.24 4.24 0 0 0 3 7.25L3 16.75A4.24 4.24 0 0 0 7.25 21L16.75 21A4.24 4.24 0 0 0 21 16.75L21 7.25A4.24 4.24 0 0 0 16.75 3Z"/></g>',
      mass: [
        [12, 12, 308.49],
        [12, 12, 0],
      ],
    },
  },
  motion: {
    ms: 1000,
    sound: [
      { m: 'plastic', t: 0.12, v: 1, p: 0.9 },
      { m: 'plastic', t: 0.42, v: 0.35, p: 1.1 },
    ],
    outline: [
      [-1, 12, 12, { sq: { push: [[0.04, 0.38, 0.5]], spring: [8, 0.4] }, s: { hold: [[-0.16, 0.02, 0.4, 0.09]], spring: [8, 0.45] } }],
      [-1, 12, 18, { y: { hold: [[1.6, 0.02, 0.4, 0.09]], spring: [8, 0.5] } }],
    ],
  },
})
export default Stop
