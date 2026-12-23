'use client'
// Link (link) — Jiggicons, https://jiggicons.com
// Part of the paid Jiggicons set: licensed to the key holder, not for redistribution.
import { createJiggicon } from 'jiggicons-react'

export const Link = createJiggicon({
  v: 1,
  id: 'link',
  name: 'Link',
  category: 'Interface',
  svg: {
    outline: {
      markup:
        '<g fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"><g data-rig-layer="0" style="transform-box:view-box;transform-origin:50% 50%"><path d="M9.17 14.83L14.83 9.17"/></g><g data-rig-layer="1" style="transform-box:view-box;transform-origin:35.25% 64.75%"><path d="M8.11 10.59L4.05 14.65A3.75 3.75 0 0 0 9.35 19.95L13.41 15.89"/></g><g data-rig-layer="2" style="transform-box:view-box;transform-origin:64.75% 35.25%"><path d="M10.59 8.11L14.65 4.05A3.75 3.75 0 0 1 19.95 9.35L15.89 13.41"/></g></g>',
      mass: [
        [12, 12, 13.76],
        [7.03, 16.97, 36.68],
        [16.97, 7.03, 36.68],
      ],
    },
    solid: {
      markup:
        '<g data-rig-layer="0" style="transform-box:view-box;transform-origin:50% 50%"><path fill="currentColor" fill-rule="evenodd" d="M8.64 14.3L14.3 8.64A0.75 0.75 0 0 1 15.36 9.7L9.7 15.36A0.75 0.75 0 0 1 8.64 14.3Z"/></g><g data-rig-layer="1" style="transform-box:view-box;transform-origin:35.25% 64.75%"><path fill="currentColor" fill-rule="evenodd" d="M5.28 15.89L9.17 12A1.25 1.25 0 0 0 7.4 10.23L3.51 14.12A4.5 4.5 0 0 0 9.25 21.01Q9.59 20.78 9.88 20.49L13.77 16.6A1.25 1.25 0 0 0 12 14.83L8.11 18.72A1.99 1.99 0 0 1 4.86 18.1A1.98 1.98 0 0 1 5.28 15.89Z"/></g><g data-rig-layer="2" style="transform-box:view-box;transform-origin:64.75% 35.25%"><path fill="currentColor" d="M10.23 7.4L14.12 3.51A4.5 4.5 0 0 1 21.01 9.25Q20.78 9.59 20.49 9.88L16.6 13.77A1.25 1.25 0 0 1 14.83 12L18.72 8.11A1.99 1.99 0 0 0 18.1 4.86A1.98 1.98 0 0 0 15.89 5.28L12 9.17A1.25 1.25 0 0 1 10.23 7.4Z"/></g>',
      mass: [
        [12, 12, 13.76],
        [7.3, 16.7, 57.92],
        [16.7, 7.3, 57.92],
      ],
    },
  },
  motion: {
    ms: 1100,
    sound: [{ m: 'metal', t: 0.3, v: 1, p: 1.1 }],
    outline: [
      [-1, 12, 12, { s: { push: [[0.035, 0.27, 0.37]], spring: [9, 0.4] } }],
      [-1, 8.46, 15.54, { x: { push: [[-1.3, 0, 0.3]], spring: [7.4, 0.42] }, y: { push: [[1.3, 0, 0.3]], spring: [7.4, 0.42] } }],
      [-1, 15.54, 8.46, { x: { push: [[1.3, 0, 0.3]], spring: [7.4, 0.42] }, y: { push: [[-1.3, 0, 0.3]], spring: [7.4, 0.42] } }],
    ],
  },
})
export default Link
