'use client'
// Full screen maximize (full-screen-maximize) — Jiggicons, https://jiggicons.com
// Part of the paid Jiggicons set: licensed to the key holder, not for redistribution.
import { createJiggicon } from 'jiggicons-react'

export const FullScreenMaximize = createJiggicon({
  v: 1,
  id: 'full-screen-maximize',
  name: 'Full screen maximize',
  category: 'Interface',
  svg: {
    outline: {
      markup:
        '<g fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"><g data-rig-layer="1" style="transform-box:view-box;transform-origin:25% 25%"><path d="M3.25 9.25L3.25 5.5A2.25 2.25 0 0 1 5.5 3.25L9.25 3.25"/></g><g data-rig-layer="2" style="transform-box:view-box;transform-origin:75% 25%"><path d="M14.75 3.25L18.5 3.25A2.25 2.25 0 0 1 20.75 5.5L20.75 9.25"/></g><g data-rig-layer="3" style="transform-box:view-box;transform-origin:25% 75%"><path d="M3.25 14.75L3.25 18.5A2.25 2.25 0 0 0 5.5 20.75L9.25 20.75"/></g><g data-rig-layer="4" style="transform-box:view-box;transform-origin:75% 75%"><path d="M14.75 20.75L18.5 20.75A2.25 2.25 0 0 0 20.75 18.5L20.75 14.75"/></g></g>',
      mass: [
        [12, 12, 0],
        [5.04, 5.04, 18.31],
        [18.96, 5.04, 18.31],
        [5.04, 18.96, 18.31],
        [18.96, 18.96, 18.31],
      ],
    },
    solid: {
      markup:
        '<g data-rig-layer="1" style="transform-box:view-box;transform-origin:25% 25%"><path fill="currentColor" fill-rule="evenodd" d="M2.5 5.5L2.5 9.25A0.75 0.75 0 0 0 4 9.25L4 5.5A1.49 1.49 0 0 1 5.5 4L9.25 4A0.75 0.75 0 0 0 9.25 2.5L5.5 2.5A3 3 0 0 0 2.5 5.5Z"/></g><g data-rig-layer="2" style="transform-box:view-box;transform-origin:75% 25%"><path fill="currentColor" fill-rule="evenodd" d="M14.75 2.5L18.5 2.5A3 3 0 0 1 21.5 5.5L21.5 9.25A0.75 0.75 0 0 1 20 9.25L20 5.5A1.49 1.49 0 0 0 18.5 4L14.75 4A0.75 0.75 0 0 1 14.75 2.5Z"/></g><g data-rig-layer="3" style="transform-box:view-box;transform-origin:25% 75%"><path fill="currentColor" fill-rule="evenodd" d="M4 18.5L4 14.75A0.75 0.75 0 0 0 2.5 14.75L2.5 18.5A3 3 0 0 0 5.5 21.5L9.25 21.5A0.75 0.75 0 0 0 9.25 20L5.5 20A1.49 1.49 0 0 1 4 18.5Z"/></g><g data-rig-layer="4" style="transform-box:view-box;transform-origin:75% 75%"><path fill="currentColor" d="M14.75 20L18.5 20A1.49 1.49 0 0 0 20 18.5L20 14.75A0.75 0.75 0 0 1 21.5 14.75L21.5 18.5A3 3 0 0 1 18.5 21.5L14.75 21.5A0.75 0.75 0 0 1 14.75 20Z"/></g>',
      mass: [
        [12, 12, 0],
        [5.04, 5.04, 18.31],
        [18.96, 5.04, 18.31],
        [5.04, 18.96, 18.31],
        [18.96, 18.96, 18.31],
      ],
    },
  },
  motion: {
    ms: 1000,
    sound: [
      { m: 'air', t: 0.12, v: 0.45, p: 1.1 },
      { m: 'blip', t: 0.22, v: 0.9 },
    ],
    outline: [
      [
        -1,
        12,
        12,
        {
          s: {
            push: [
              [-0.06, 0, 0.1],
              [0.14, 0.08, 0.3],
            ],
            spring: [7, 0.42],
          },
        },
      ],
      [
        -1,
        6,
        6,
        {
          x: {
            push: [
              [0.6, 0, 0.1],
              [-2.2, 0.08, 0.3],
            ],
            spring: [7, 0.42],
          },
          y: {
            push: [
              [0.6, 0, 0.1],
              [-2.2, 0.08, 0.3],
            ],
            spring: [7, 0.42],
          },
        },
      ],
      [
        -1,
        18,
        6,
        {
          x: {
            push: [
              [-0.6, 0, 0.1],
              [2.2, 0.092, 0.3],
            ],
            spring: [7, 0.42],
          },
          y: {
            push: [
              [0.6, 0, 0.1],
              [-2.2, 0.092, 0.3],
            ],
            spring: [7, 0.42],
          },
        },
      ],
      [
        -1,
        6,
        18,
        {
          x: {
            push: [
              [0.6, 0, 0.1],
              [-2.2, 0.104, 0.3],
            ],
            spring: [7, 0.42],
          },
          y: {
            push: [
              [-0.6, 0, 0.1],
              [2.2, 0.104, 0.3],
            ],
            spring: [7, 0.42],
          },
        },
      ],
      [
        -1,
        18,
        18,
        {
          x: {
            push: [
              [-0.6, 0, 0.1],
              [2.2, 0.116, 0.3],
            ],
            spring: [7, 0.42],
          },
          y: {
            push: [
              [-0.6, 0, 0.1],
              [2.2, 0.116, 0.3],
            ],
            spring: [7, 0.42],
          },
        },
      ],
    ],
  },
})
export default FullScreenMaximize
