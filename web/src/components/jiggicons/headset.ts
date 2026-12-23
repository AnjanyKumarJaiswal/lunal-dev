'use client'
// Headset (headset) — Jiggicons, https://jiggicons.com
import { createJiggicon } from 'jiggicons-react'

export const Headset = createJiggicon({
  v: 1,
  id: 'headset',
  name: 'Headset',
  category: 'Media',
  svg: {
    outline: {
      markup:
        '<g fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"><g data-rig-layer="0" style="transform-box:view-box;transform-origin:50% 89.58%"><path d="M5 10L5 9.75A7 7 0 0 1 19 9.75L19 10"/></g><g data-rig-layer="0" style="transform-box:view-box;transform-origin:50% 89.58%"><path d="M5 10A2.25 2.25 0 0 1 7.25 12.25L7.25 14.5A2.25 2.25 0 0 1 5 16.75A2.25 2.25 0 0 1 2.75 14.5L2.75 12.25A2.25 2.25 0 0 1 5 10Z"/></g><g data-rig-layer="0" style="transform-box:view-box;transform-origin:50% 89.58%"><path d="M19 10A2.25 2.25 0 0 1 21.25 12.25L21.25 14.5A2.25 2.25 0 0 1 19 16.75A2.25 2.25 0 0 1 16.75 14.5L16.75 12.25A2.25 2.25 0 0 1 19 10Z"/></g><g data-rig-layer="0" style="transform-box:view-box;transform-origin:50% 89.58%"><path d="M19 16.75L19 17A3 3 0 0 1 16 20L14.5 20"/></g><g data-rig-layer="0" style="transform-box:view-box;transform-origin:50% 89.58%"><g data-rig-layer="1" style="transform-box:view-box;transform-origin:60.42% 83.33%"><path d="M11.85 18.9L13.4 18.9A1.1 1.1 0 0 1 14.5 20A1.1 1.1 0 0 1 13.4 21.1L11.85 21.1A1.1 1.1 0 0 1 10.75 20A1.1 1.1 0 0 1 11.85 18.9Z" fill="currentColor"/></g></g></g>',
      mass: [
        [12.46, 11.75, 130.5],
        [12.62, 20, 16.49],
      ],
    },
    solid: {
      markup:
        '<g data-rig-layer="0" style="transform-box:view-box;transform-origin:50% 89.58%"><path fill="currentColor" fill-rule="evenodd" d="M5 8.25Q4.69 8.25 4.39 8.3A7.74 7.74 0 0 1 17.48 4.27A7.73 7.73 0 0 1 19.61 8.3A3.99 3.99 0 0 0 18.27 8.32Q18.18 8.33 18.09 8.35A6.25 6.25 0 0 0 5.91 8.35Q5.82 8.33 5.73 8.32Q5.37 8.25 5 8.25Z"/></g><g data-rig-layer="0" style="transform-box:view-box;transform-origin:50% 89.58%"><path fill="currentColor" fill-rule="evenodd" d="M5 9.25A3 3 0 0 1 8 12.25L8 14.5A3 3 0 0 1 2.05 15.05Q2 14.78 2 14.5L2 12.25A3 3 0 0 1 5 9.25Z"/></g><g data-rig-layer="0" style="transform-box:view-box;transform-origin:50% 89.58%"><path fill="currentColor" fill-rule="evenodd" d="M19.55 9.3A3 3 0 0 0 16 12.25L16 14.5A3 3 0 0 0 21.95 15.05Q22 14.78 22 14.5L22 12.25A2.99 2.99 0 0 0 19.55 9.3Z"/></g><g data-rig-layer="0" style="transform-box:view-box;transform-origin:50% 89.58%"><path fill="currentColor" d="M19.75 16.75L19.75 17A3.74 3.74 0 0 1 16 20.75L14.5 20.75A0.75 0.75 0 0 1 14.5 19.25L16 19.25A2.24 2.24 0 0 0 18.25 17L18.25 16.75A0.75 0.75 0 0 1 19.75 16.75Z"/></g><g data-rig-layer="0" style="transform-box:view-box;transform-origin:50% 89.58%"><g data-rig-layer="1" style="transform-box:view-box;transform-origin:60.42% 83.33%"><path fill="currentColor" fill-rule="evenodd" d="M13.4 18.15L11.85 18.15A1.84 1.84 0 0 0 10.54 21.31A1.83 1.83 0 0 0 11.85 21.85L13.4 21.85A1.84 1.84 0 0 0 14.71 18.69A1.83 1.83 0 0 0 13.4 18.15Z"/></g></g>',
      mass: [
        [12.43, 11.8, 141],
        [12.62, 20, 16.49],
      ],
    },
  },
  motion: {
    ms: 1100,
    sound: [
      { m: 'bubble', t: 0.29, v: 0.8, p: 1 },
      { m: 'bubble', t: 0.46, v: 0.4, p: 1.1 },
    ],
    outline: [
      [
        -1,
        12,
        21.5,
        {
          y: {
            push: [
              [0.9, 0.02, 0.14],
              [-0.5, 0.13, 0.28],
            ],
            spring: [6.5, 0.45],
          },
          r: {
            push: [
              [-3, 0.02, 0.16],
              [2, 0.15, 0.3],
            ],
            spring: [5.5, 0.4],
          },
        },
      ],
      [
        0,
        14.5,
        20,
        {
          s: {
            push: [
              [0.32, 0.2, 0.34],
              [0.22, 0.38, 0.52],
            ],
            spring: [8, 0.42],
          },
        },
      ],
    ],
  },
})
export default Headset
