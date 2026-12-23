'use client'
// Pin off (pin-off) — Jiggicons, https://jiggicons.com
// Part of the paid Jiggicons set: licensed to the key holder, not for redistribution.
import { createJiggicon } from 'jiggicons-react'

export const PinOff = createJiggicon({
  v: 1,
  id: 'pin-off',
  name: 'Pin off',
  category: 'Interface',
  svg: {
    outline: {
      markup:
        '<g fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"><g data-rig-layer="0" style="transform-box:view-box;transform-origin:50% 50%"><path d="M9.35 14.65L3.16 20.84"/></g><g data-rig-layer="0" style="transform-box:view-box;transform-origin:50% 50%"><path d="M15.71 12.88L17.48 11.12L17.83 11.47A1.99 1.99 0 0 0 20.66 11.47L21.05 11.08A2.44 2.44 0 0 0 21.05 7.62L16.38 2.95A2.44 2.44 0 0 0 12.92 2.95L12.53 3.34A1.99 1.99 0 0 0 12.53 6.17L12.88 6.52L11.12 8.29L12.18 9.35L14.05 7.47A1.34 1.34 0 0 0 14.05 5.57L13.59 5.11A0.5 0.5 0 0 1 13.59 4.4L13.98 4.01A0.94 0.94 0 0 1 15.32 4.01L19.99 8.68A0.94 0.94 0 0 1 19.99 10.02L19.6 10.41A0.5 0.5 0 0 1 18.89 10.41L18.43 9.95A1.34 1.34 0 0 0 16.53 9.95L14.65 11.82L15.71 12.88Z" fill="currentColor" stroke="none" fill-rule="evenodd"/></g><g data-rig-layer="0" style="transform-box:view-box;transform-origin:50% 50%"><path d="M5.46 8.29Q5.42 8.32 5.39 8.36L5.35 8.39A2.34 2.34 0 0 0 5.35 11.72L12.28 18.65A2.34 2.34 0 0 0 15.61 18.65L15.64 18.61Q15.68 18.58 15.71 18.54L14.65 17.48Q14.62 17.52 14.58 17.55L14.55 17.59A0.84 0.84 0 0 1 13.34 17.59L6.41 10.66A0.84 0.84 0 0 1 6.41 9.45L6.45 9.42Q6.48 9.38 6.52 9.35L5.46 8.29Z" fill="currentColor" stroke="none" fill-rule="evenodd"/></g><g data-rig-layer="0" style="transform-box:view-box;transform-origin:50% 50%"><path d="M3.25 3.25L20.75 20.75"/></g></g>',
      mass: [[12.59, 11.41, 208.02]],
    },
    solid: {
      markup:
        '<g data-rig-layer="0" style="transform-box:view-box;transform-origin:50% 50%"><path fill="currentColor" fill-rule="evenodd" d="M2.63 20.31L7.58 15.36L8.64 16.42L3.69 21.37A0.75 0.75 0 0 1 2.63 21.37A0.75 0.75 0 0 1 2.63 20.31Z"/></g><g data-rig-layer="0" style="transform-box:view-box;transform-origin:50% 50%"><path fill="currentColor" fill-rule="evenodd" d="M10.94 8.46L12.88 6.52L12.53 6.17A1.99 1.99 0 0 1 12.53 3.34L12.92 2.95A2.44 2.44 0 0 1 16.38 2.95L21.05 7.62A2.44 2.44 0 0 1 21.05 11.08L20.66 11.47A1.99 1.99 0 0 1 17.83 11.47L17.48 11.12L15.54 13.06L10.94 8.46Z"/></g><g data-rig-layer="0" style="transform-box:view-box;transform-origin:50% 50%"><path fill="currentColor" fill-rule="evenodd" d="M5.65 8.13L15.87 18.35Q15.77 18.49 15.64 18.61L15.61 18.65A2.34 2.34 0 0 1 12.28 18.65L5.35 11.72A2.34 2.34 0 0 1 5.35 8.39L5.39 8.36Q5.51 8.23 5.65 8.13Z"/></g><g data-rig-layer="0" style="transform-box:view-box;transform-origin:50% 50%"><path fill="currentColor" d="M3.78 2.72L21.28 20.22A0.75 0.75 0 0 1 20.22 21.28L2.72 3.78A0.75 0.75 0 0 1 3.78 2.72Z"/></g>',
      mass: [[12.59, 11.41, 208.02]],
    },
  },
  motion: {
    ms: 1150,
    sound: [
      { m: 'plastic', t: 0.15, v: 0.6, p: 1.05 },
      { m: 'plastic', t: 0.36, v: 0.2, p: 0.7 },
    ],
    outline: [
      [
        -1,
        12,
        12,
        {
          x: {
            push: [
              [0.8, 0, 0.1],
              [-0.9, 0.08, 0.18],
              [-1.1, 0.26, 0.34],
              [1.1, 0.34, 0.42],
              [-0.7, 0.42, 0.5],
              [0.3, 0.5, 0.58],
            ],
            spring: [9, 0.4],
          },
          y: {
            push: [
              [-0.8, 0, 0.1],
              [0.9, 0.08, 0.18],
            ],
            spring: [8, 0.6],
          },
        },
      ],
    ],
  },
})
export default PinOff
