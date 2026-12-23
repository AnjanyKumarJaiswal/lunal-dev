// Cart (cart) — Jiggicons, https://jiggicons.com
import type { JiggiconData } from 'jiggicons'
const cart: JiggiconData = {
  v: 1,
  id: 'cart',
  name: 'Cart',
  category: 'Commerce',
  svg: {
    outline: {
      markup:
        '<g fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"><g data-rig-layer="0" style="transform-box:view-box;transform-origin:50% 88.33%"><g data-rig-layer="1" style="transform-box:view-box;transform-origin:72.92% 82.5%"><path d="M5.49 6.8L19.25 6.8A1.75 1.75 0 0 1 20.95 8.98L20.18 11.98A1.75 1.75 0 0 1 18.49 13.3L6.76 13.3Z"/></g></g><g data-rig-layer="0" style="transform-box:view-box;transform-origin:50% 88.33%"><g data-rig-layer="1" style="transform-box:view-box;transform-origin:72.92% 82.5%"><path d="M3 3.55L3.94 3.55A1.1 1.1 0 0 1 5.02 4.44L7.15 15.29A1.25 1.25 0 0 0 8.38 16.3L19.25 16.3"/></g></g><g data-rig-layer="0" style="transform-box:view-box;transform-origin:50% 88.33%"><g data-rig-layer="1" style="transform-box:view-box;transform-origin:72.92% 82.5%"><path d="M8.1 19.8A1.4 1.4 0 0 1 10.9 19.8A1.4 1.4 0 0 1 8.1 19.8Z" fill="currentColor" stroke="none"/></g></g><g data-rig-layer="0" style="transform-box:view-box;transform-origin:50% 88.33%"><path d="M16.1 19.8A1.4 1.4 0 0 1 17.5 18.4A1.4 1.4 0 0 1 18.9 19.8A1.4 1.4 0 0 1 17.5 21.2A1.4 1.4 0 0 1 16.1 19.8Z" fill="currentColor" stroke="none"/></g></g>',
      mass: [
        [17.5, 19.8, 6.15],
        [12.17, 10.84, 172.43],
      ],
    },
  },
  motion: {
    ms: 900,
    sound: [
      { m: 'rubber', t: 0.265, v: 1 },
      { m: 'metal', t: 0.36, v: 0.35 },
    ],
    outline: [
      [
        -1,
        12,
        21.2,
        {
          x: {
            push: [
              [-1.5, 0, 0.12],
              [2.1, 0.1, 0.38],
            ],
            spring: [6.6, 0.52],
          },
        },
      ],
      [0, 17.5, 19.8, { r: { push: [[6.5, 0.22, 0.32]], spring: [6, 0.29] } }],
    ],
    dir: [1, 0],
  },
}
export default cart
