'use client'
// Bot (bot) — Jiggicons, https://jiggicons.com
import { createJiggicon } from 'jiggicons-react'

export const Bot = createJiggicon({
  v: 1,
  id: 'bot',
  name: 'Bot',
  category: 'Technology',
  svg: {
    outline: {
      markup:
        '<g fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"><g data-rig-layer="0" style="transform-box:view-box;transform-origin:50% 87.5%"><path d="M2.75 12.5L2.75 15.5M21.25 12.5L21.25 15.5"/></g><g data-rig-layer="0" style="transform-box:view-box;transform-origin:50% 87.5%"><path d="M9 7.5L15 7.5A3.5 3.5 0 0 1 18.5 11L18.5 16.75A3.5 3.5 0 0 1 15 20.25L9 20.25A3.5 3.5 0 0 1 5.5 16.75L5.5 11A3.5 3.5 0 0 1 9 7.5Z"/></g><g data-rig-layer="0" style="transform-box:view-box;transform-origin:50% 87.5%"><g data-rig-layer="1" style="transform-box:view-box;transform-origin:50% 31.25%"><path d="M12 7.5L12 5"/><path d="M10.7 3.75A1.3 1.3 0 0 1 13.3 3.75A1.3 1.3 0 0 1 10.7 3.75Z" fill="currentColor" stroke="none"/></g></g><g data-rig-layer="0" style="transform-box:view-box;transform-origin:50% 87.5%"><g data-rig-layer="2" style="transform-box:view-box;transform-origin:38.54% 56.25%"><path d="M9.25 12.75L9.25 14.25" stroke-width="2.2"/></g></g><g data-rig-layer="0" style="transform-box:view-box;transform-origin:50% 87.5%"><g data-rig-layer="3" style="transform-box:view-box;transform-origin:61.46% 56.25%"><path d="M14.75 12.75L14.75 14.25" stroke-width="2.2"/></g></g></g>',
      mass: [
        [12, 13.89, 203.64],
        [12, 5.05, 9.97],
        [9.25, 13.5, 7.09],
        [14.75, 13.5, 7.09],
      ],
    },
    solid: {
      markup:
        '<g data-rig-layer="0" style="transform-box:view-box;transform-origin:50% 87.5%"><path fill="currentColor" fill-rule="evenodd" d="M3.5 12.5L3.5 15.5A0.75 0.75 0 0 1 2 15.5L2 12.5A0.75 0.75 0 0 1 3.5 12.5ZM22 12.5L22 15.5A0.75 0.75 0 0 1 20.5 15.5L20.5 12.5A0.75 0.75 0 0 1 22 12.5Z"/></g><g data-rig-layer="0" style="transform-box:view-box;transform-origin:50% 87.5%"><path fill="currentColor" fill-rule="evenodd" d="M15 6.75L9 6.75A4.24 4.24 0 0 0 4.75 11L4.75 16.75A4.24 4.24 0 0 0 9 21L15 21A4.24 4.24 0 0 0 19.25 16.75L19.25 11A4.24 4.24 0 0 0 15 6.75ZM10.35 12.75L10.35 14.25A1.1 1.1 0 0 1 8.15 14.25L8.15 12.75A1.1 1.1 0 0 1 10.35 12.75ZM15.85 14.25L15.85 12.75A1.1 1.1 0 0 0 13.65 12.75L13.65 14.25A1.1 1.1 0 0 0 15.85 14.25Z"/></g><g data-rig-layer="0" style="transform-box:view-box;transform-origin:50% 87.5%"><g data-rig-layer="1" style="transform-box:view-box;transform-origin:50% 31.25%"><path fill="currentColor" fill-rule="evenodd" d="M12 2.45A1.3 1.3 0 0 0 11.27 4.83A0.75 0.75 0 0 0 11.25 5L11.25 7.5A0.75 0.75 0 0 0 12.75 7.5L12.75 5A0.75 0.75 0 0 0 12.73 4.83A1.3 1.3 0 0 0 12 2.45Z"/></g></g>',
      mass: [
        [12, 13.89, 203.64],
        [12, 5.05, 9.97],
        [12, 12, 0],
        [12, 12, 0],
      ],
    },
  },
  motion: {
    ms: 1200,
    sound: [
      { m: 'blip', t: 0.07, v: 0.45, p: 1.2 },
      { m: 'plastic', t: 0.3, v: 0.85, p: 1.05 },
    ],
    outline: [
      [
        -1,
        12,
        21,
        {
          y: {
            push: [
              [0.45, 0, 0.08],
              [-1.8, 0.06, 0.27],
            ],
            spring: [6.6, 0.45],
          },
          r: {
            push: [
              [-9, 0.12, 0.34],
              [5, 0.32, 0.5],
            ],
            spring: [4.4, 0.34],
          },
          sq: {
            push: [
              [0.07, 0, 0.09],
              [0.06, 0.27, 0.39],
            ],
            spring: [7.5, 0.42],
          },
        },
      ],
      [0, 12, 7.5, { r: { follow: [0, 'r'], relative: true, gain: 2.2, spring: [3.6, 0.25] } }],
      [0, 9.25, 13.5, { sq: { push: [[0.62, 0.36, 0.46]], spring: [12, 0.6] }, s: { follow: [2, 'sq'], gain: -0.4, spring: [16, 1] } }],
      [0, 14.75, 13.5, { sq: { push: [[0.62, 0.36, 0.46]], spring: [12, 0.6] }, s: { follow: [3, 'sq'], gain: -0.4, spring: [16, 1] } }],
    ],
  },
})
export default Bot
