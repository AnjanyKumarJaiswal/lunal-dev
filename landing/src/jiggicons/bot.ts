// Bot (bot) — Jiggicons, https://jiggicons.com
import type { JiggiconData } from 'jiggicons'
const bot: JiggiconData = {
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
}
export default bot
