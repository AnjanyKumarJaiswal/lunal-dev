'use client'
// Pin (pin) — Jiggicons, https://jiggicons.com
import { createJiggicon } from 'jiggicons-react'

export const Pin = createJiggicon({
  v: 1,
  id: 'pin',
  name: 'Pin',
  category: 'Interface',
  svg: {
    outline: {
      markup:
        '<g fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"><g data-rig-layer="0" style="transform-box:view-box;transform-origin:13.33% 86.67%"><path d="M9.35 14.65L3.16 20.84"/></g><g data-rig-layer="0" style="transform-box:view-box;transform-origin:13.33% 86.67%"><path d="M13.45 3.48A1.7 1.7 0 0 1 15.85 3.48L20.52 8.15A1.7 1.7 0 0 1 20.52 10.55L20.13 10.94A1.25 1.25 0 0 1 18.36 10.94L17.9 10.48A0.6 0.6 0 0 0 17.06 10.48L13.63 13.91A0.3 0.3 0 0 1 13.2 13.91L10.09 10.8A0.3 0.3 0 0 1 10.09 10.37L13.52 6.94A0.6 0.6 0 0 0 13.52 6.1L13.06 5.64A1.25 1.25 0 0 1 13.06 3.87Z"/></g><g data-rig-layer="0" style="transform-box:view-box;transform-origin:13.33% 86.67%"><path d="M8.18 8.89L15.11 15.82A1.6 1.6 0 0 1 15.11 18.08L15.08 18.12A1.6 1.6 0 0 1 12.81 18.12L5.88 11.19A1.6 1.6 0 0 1 5.88 8.92L5.92 8.89A1.6 1.6 0 0 1 8.18 8.89Z"/></g></g>',
      mass: [[12.73, 11.27, 169.13]],
    },
    solid: {
      markup:
        '<g data-rig-layer="0" style="transform-box:view-box;transform-origin:13.33% 86.67%"><path fill="currentColor" fill-rule="evenodd" d="M7.58 15.36L2.63 20.31A0.75 0.75 0 0 0 3.16 21.59A0.75 0.75 0 0 0 3.69 21.37L8.64 16.42L7.58 15.36Z"/></g><g data-rig-layer="0" style="transform-box:view-box;transform-origin:13.33% 86.67%"><path fill="currentColor" fill-rule="evenodd" d="M12.92 2.95A2.44 2.44 0 0 1 16.38 2.95L21.05 7.62A2.44 2.44 0 0 1 21.05 11.08L20.66 11.47A1.99 1.99 0 0 1 17.83 11.47L17.48 11.12L15.18 13.41L10.59 8.82L12.88 6.52L12.53 6.17A1.99 1.99 0 0 1 12.53 3.34L12.92 2.95Z"/></g><g data-rig-layer="0" style="transform-box:view-box;transform-origin:13.33% 86.67%"><path fill="currentColor" fill-rule="evenodd" d="M15.64 15.29L8.71 8.36A2.34 2.34 0 0 0 5.39 8.36L5.35 8.39A2.34 2.34 0 0 0 5.35 11.72L12.28 18.65A2.34 2.34 0 0 0 15.61 18.65L15.64 18.61A2.34 2.34 0 0 0 15.64 15.29Z"/></g>',
      mass: [[12.73, 11.27, 169.13]],
    },
  },
  motion: {
    ms: 1100,
    sound: [
      { m: 'wood', t: 0.19, v: 0.9, p: 1.15 },
      { m: 'plastic', t: 0.21, v: 0.3, p: 1.25 },
    ],
    outline: [
      [
        -1,
        3.2,
        20.8,
        {
          x: {
            push: [
              [1.3, 0, 0.12],
              [-1.4, 0.1, 0.22],
            ],
            spring: [8, 0.58],
          },
          y: {
            push: [
              [-1.3, 0, 0.12],
              [1.4, 0.1, 0.22],
            ],
            spring: [8, 0.58],
          },
          r: {
            push: [
              [-8, 0.19, 0.29],
              [5, 0.29, 0.4],
            ],
            spring: [6.5, 0.3],
          },
        },
      ],
    ],
    dir: [-1, 1],
  },
})
export default Pin
