'use client'
// Link dismiss (link-dismiss) — Jiggicons, https://jiggicons.com
// Part of the paid Jiggicons set: licensed to the key holder, not for redistribution.
import { createJiggicon } from 'jiggicons-react'

export const LinkDismiss = createJiggicon({
  v: 1,
  id: 'link-dismiss',
  name: 'Link dismiss',
  category: 'Interface',
  svg: {
    outline: {
      markup:
        '<g fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"><g data-rig-layer="0" style="transform-box:view-box;transform-origin:50% 50%"><path d="M9.17 14.83L14.83 9.17"/></g><g data-rig-layer="1" style="transform-box:view-box;transform-origin:35.25% 64.75%"><path d="M4.58 15.18L8.64 11.12A0.75 0.75 0 0 0 7.58 10.06L3.51 14.12A4.5 4.5 0 0 0 9.25 21.01Q9.59 20.78 9.88 20.49L13.94 16.42A0.75 0.75 0 0 0 13.99 16.37A1.99 1.99 0 0 1 14.02 15.44A0.75 0.75 0 0 0 12.88 15.36L8.82 19.42A3 3 0 0 1 4.22 15.6Q4.38 15.38 4.58 15.18Z" fill="currentColor" stroke="none" fill-rule="evenodd"/></g><g data-rig-layer="2" style="transform-box:view-box;transform-origin:64.75% 35.25%"><path d="M14.12 3.51L10.06 7.58A0.75 0.75 0 0 0 11.12 8.64L15.18 4.58A3 3 0 0 1 19.78 8.4Q19.62 8.62 19.42 8.82L15.36 12.88A0.75 0.75 0 0 0 15.44 14.02A1.99 1.99 0 0 1 16.37 13.99A0.75 0.75 0 0 0 16.42 13.94L20.49 9.88A4.5 4.5 0 0 0 14.75 2.99Q14.41 3.22 14.12 3.51Z" fill="currentColor" stroke="none" fill-rule="evenodd"/></g><g data-rig-layer="3" style="transform-box:view-box;transform-origin:72.92% 72.92%"><path d="M15.95 15.95L20.55 20.55M20.55 15.95L15.95 20.55"/></g></g>',
      mass: [
        [12, 12, 13.76],
        [7.03, 16.97, 36.68],
        [16.97, 7.03, 36.68],
        [18.25, 18.25, 20.79],
      ],
    },
    solid: {
      markup:
        '<g data-rig-layer="0" style="transform-box:view-box;transform-origin:50% 50%"><path fill="currentColor" fill-rule="evenodd" d="M8.64 14.3L14.3 8.64A0.75 0.75 0 0 1 15.36 9.7L9.7 15.36A0.75 0.75 0 0 1 8.64 14.3Z"/></g><g data-rig-layer="1" style="transform-box:view-box;transform-origin:35.25% 64.75%"><path fill="currentColor" fill-rule="evenodd" d="M5.28 15.89L9.17 12A1.25 1.25 0 0 0 7.4 10.23L3.51 14.12A4.5 4.5 0 0 0 9.25 21.01Q9.59 20.78 9.88 20.49L11.28 19.09A6.24 6.24 0 0 1 11.22 15.61L8.11 18.72A1.99 1.99 0 0 1 4.86 18.1A1.98 1.98 0 0 1 5.28 15.89Z"/></g><g data-rig-layer="2" style="transform-box:view-box;transform-origin:64.75% 35.25%"><path fill="currentColor" fill-rule="evenodd" d="M10.23 7.4L14.12 3.51A4.5 4.5 0 0 1 21.01 9.25Q20.78 9.59 20.49 9.88L19.09 11.28A6.24 6.24 0 0 0 15.61 11.22L18.72 8.11A1.99 1.99 0 0 0 18.1 4.86A1.98 1.98 0 0 0 15.89 5.28L12 9.17A1.25 1.25 0 0 1 10.23 7.4Z"/></g><g data-rig-layer="3" style="transform-box:view-box;transform-origin:72.92% 72.92%"><path fill="currentColor" fill-rule="evenodd" d="M12 17.25A5.25 5.25 0 0 1 22.41 16.29A5.25 5.25 0 0 1 12.37 19.18A5.24 5.24 0 0 1 12 17.25ZM15.84 14.96L17.25 16.37L18.66 14.96A0.63 0.63 0 0 1 19.54 15.84L18.13 17.25L19.54 18.66A0.63 0.63 0 0 1 18.66 19.54L17.25 18.13L15.84 19.54A0.63 0.63 0 0 1 14.96 18.66L16.37 17.25L14.96 15.84A0.63 0.63 0 0 1 15.84 14.96Z"/></g>',
      mass: [
        [12, 12, 13.76],
        [7.3, 16.7, 57.92],
        [16.7, 7.3, 57.92],
        [17.25, 17.25, 86.59],
      ],
    },
  },
  motion: {
    ms: 1200,
    sound: [
      { m: 'metal', t: 0.12, v: 0.35, p: 0.9 },
      { m: 'plastic', t: 0.4, v: 0.6, p: 0.82 },
    ],
    outline: [
      [-1, 12, 12, {}],
      [-1, 8.46, 15.54, { x: { hold: [[-1.1, 0, 0.62, 0.14]], spring: [5, 0.6] }, y: { hold: [[1.1, 0, 0.62, 0.14]], spring: [5, 0.6] } }],
      [-1, 15.54, 8.46, { x: { hold: [[1.1, 0, 0.62, 0.14]], spring: [5, 0.6] }, y: { hold: [[-1.1, 0, 0.62, 0.14]], spring: [5, 0.6] } }],
      [
        -1,
        17.5,
        17.5,
        {
          x: {
            push: [
              [0.55, 0.3, 0.38],
              [-0.55, 0.38, 0.46],
              [0.45, 0.46, 0.54],
              [-0.25, 0.54, 0.62],
            ],
            spring: [9, 0.35],
          },
          r: {
            push: [
              [9, 0.3, 0.38],
              [-9, 0.38, 0.46],
              [6, 0.46, 0.54],
              [-3, 0.54, 0.62],
            ],
            spring: [9, 0.35],
          },
        },
      ],
    ],
  },
})
export default LinkDismiss
