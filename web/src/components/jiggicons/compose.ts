'use client'
// Compose (compose) — Jiggicons, https://jiggicons.com
// Part of the paid Jiggicons set: licensed to the key holder, not for redistribution.
import { createJiggicon } from 'jiggicons-react'

export const Compose = createJiggicon({
  v: 1,
  id: 'compose',
  name: 'Compose',
  category: 'Communication',
  svg: {
    outline: {
      markup:
        '<g fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"><g data-rig-layer="0" style="transform-box:view-box;transform-origin:44.79% 86.46%"><path d="M14.05 5L6 5A3.49 3.49 0 0 0 2.5 8.5L2.5 18A3.49 3.49 0 0 0 6 21.5L15.5 21.5A3.49 3.49 0 0 0 19 18L19 9.95L17.5 11.45L17.5 18A1.99 1.99 0 0 1 15.5 20L6 20A1.99 1.99 0 0 1 4 18L4 8.5A1.99 1.99 0 0 1 6 6.5L12.55 6.5L14.05 5Z" fill="currentColor" stroke="none" fill-rule="evenodd"/></g><g data-rig-layer="2" style="transform-box:view-box;transform-origin:28.13% 71.88%"><path d="M6.75 17.25L12.75 17.25"/></g><g data-rig-layer="1" style="transform-box:view-box;transform-origin:39.58% 60.42%"><path d="M17.66 3.87A1 1 0 0 1 19.07 3.87L20.13 4.93A1 1 0 0 1 20.13 6.34L13.48 13A0.4 0.4 0 0 1 13.33 13.09L10.53 14.11A0.5 0.5 0 0 1 9.89 13.47L10.91 10.67A0.4 0.4 0 0 1 11 10.52Z"/></g><g data-rig-layer="1" style="transform-box:view-box;transform-origin:39.58% 60.42%"><path d="M16.07 5.46L18.54 7.93"/></g></g>',
      mass: [
        [10.75, 13.25, 261.73],
        [15.33, 8.67, 74.59],
        [9.75, 17.25, 10.76],
      ],
    },
    solid: {
      markup:
        '<g data-rig-layer="0" style="transform-box:view-box;transform-origin:44.79% 86.46%"><path fill="currentColor" fill-rule="evenodd" d="M9.76 9.29L14.05 5L6 5A3.49 3.49 0 0 0 2.5 8.5L2.5 18A3.49 3.49 0 0 0 6 21.5L15.5 21.5A3.49 3.49 0 0 0 19 18L19 9.95L14.71 14.24Q14.38 14.57 13.93 14.74L11.13 15.75A2.25 2.25 0 0 1 8.25 12.87L9.26 10.07Q9.43 9.62 9.76 9.29ZM12.75 16.5L6.75 16.5A0.75 0.75 0 0 0 6.75 18L12.75 18A0.75 0.75 0 0 0 12.75 16.5Z"/></g><g data-rig-layer="1" style="transform-box:view-box;transform-origin:39.58% 60.42%"><path fill="currentColor" fill-rule="evenodd" d="M17.13 3.34A1.74 1.74 0 0 1 19.6 3.34L20.66 4.4A1.74 1.74 0 0 1 20.66 6.87L19.07 8.46A0.75 0.75 0 0 0 19.07 7.4L16.6 4.93A0.75 0.75 0 0 0 15.54 4.93L17.13 3.34ZM15.54 4.93A0.75 0.75 0 0 0 15.54 5.99L18.01 8.46A0.75 0.75 0 0 0 19.07 8.46L14.01 13.53Q13.83 13.71 13.59 13.8L10.79 14.81A1.25 1.25 0 0 1 9.19 13.21L10.2 10.41Q10.29 10.17 10.47 9.99L15.54 4.93Z"/></g>',
      mass: [
        [10.75, 13.25, 261.73],
        [15.13, 8.87, 67.58],
        [12, 12, 0],
      ],
    },
  },
  motion: {
    ms: 1100,
    sound: [
      { m: 'paper', t: 0.19, v: 0.7, p: 1.05 },
      { m: 'paper', t: 0.36, v: 0.4, p: 1.2 },
    ],
    outline: [
      [-1, 10.75, 20.75, { sq: { push: [[0.03, 0.14, 0.26]], spring: [7.5, 0.45] } }],
      [
        -1,
        9.5,
        14.5,
        {
          x: {
            push: [
              [0.7, 0, 0.13],
              [0.3, 0.2, 0.27],
              [-0.3, 0.27, 0.34],
              [0.3, 0.34, 0.41],
              [1, 0.47, 0.68],
            ],
            spring: [8.5, 0.55],
          },
          y: {
            push: [
              [-0.7, 0, 0.13],
              [-0.2, 0.27, 0.34],
              [-1, 0.47, 0.68],
            ],
            spring: [8.5, 0.55],
          },
        },
      ],
      [-1, 6.75, 17.25, { sq: { push: [[-0.47, 0.02, 0.46]], spring: [7, 0.6] }, s: { push: [[-0.47, 0.02, 0.46]], spring: [7, 0.6] } }],
    ],
    dir: [1, 0],
  },
})
export default Compose
