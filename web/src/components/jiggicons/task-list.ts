'use client'
// Task list (task-list) — Jiggicons, https://jiggicons.com
// Part of the paid Jiggicons set: licensed to the key holder, not for redistribution.
import { createJiggicon } from 'jiggicons-react'

export const TaskList = createJiggicon({
  v: 1,
  id: 'task-list',
  name: 'Task list',
  category: 'Files & office',
  svg: {
    outline: {
      markup:
        '<g fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"><g data-rig-layer="1" style="transform-box:view-box;transform-origin:19.79% 30.21%"><path d="M3 5.5L4.46 6.96A0.4 0.4 0 0 0 5.03 6.95L8 3.75"/></g><g data-rig-layer="2" style="transform-box:view-box;transform-origin:66.67% 22.92%"><path d="M11.25 5.5L21 5.5"/></g><g data-rig-layer="3" style="transform-box:view-box;transform-origin:19.79% 57.29%"><path d="M3 12L4.46 13.46A0.4 0.4 0 0 0 5.03 13.45L8 10.25"/></g><g data-rig-layer="4" style="transform-box:view-box;transform-origin:66.67% 50%"><path d="M11.25 12L21 12"/></g><g data-rig-layer="5" style="transform-box:view-box;transform-origin:19.79% 84.38%"><path d="M3 18.5L4.46 19.96A0.4 0.4 0 0 0 5.03 19.95L8 16.75"/></g><g data-rig-layer="6" style="transform-box:view-box;transform-origin:66.67% 77.08%"><path d="M11.25 18.5L21 18.5"/></g></g>',
      mass: [
        [12, 12, 0],
        [5.54, 5.6, 12.36],
        [16.12, 5.5, 16.39],
        [5.54, 12.1, 12.36],
        [16.13, 12, 16.39],
        [5.54, 18.6, 12.36],
        [16.13, 18.5, 16.39],
      ],
    },
    solid: {
      markup:
        '<g data-rig-layer="1" style="transform-box:view-box;transform-origin:19.79% 30.21%"><path fill="currentColor" fill-rule="evenodd" d="M4.73 6.17L3.53 4.97A0.75 0.75 0 0 0 2.47 6.03L3.93 7.49A1.14 1.14 0 0 0 5.58 7.46L8.55 4.26A0.75 0.75 0 0 0 7.45 3.24L4.73 6.17Z"/></g><g data-rig-layer="2" style="transform-box:view-box;transform-origin:66.67% 22.92%"><path fill="currentColor" fill-rule="evenodd" d="M11.25 4.75L21 4.75A0.75 0.75 0 0 1 21 6.25L11.25 6.25A0.75 0.75 0 0 1 11.25 4.75Z"/></g><g data-rig-layer="3" style="transform-box:view-box;transform-origin:19.79% 57.29%"><path fill="currentColor" fill-rule="evenodd" d="M4.73 12.67L3.53 11.47A0.75 0.75 0 0 0 2.47 12.53L3.93 13.99A1.14 1.14 0 0 0 5.58 13.96L8.55 10.76A0.75 0.75 0 0 0 7.45 9.74L4.73 12.67Z"/></g><g data-rig-layer="4" style="transform-box:view-box;transform-origin:66.67% 50%"><path fill="currentColor" fill-rule="evenodd" d="M11.25 11.25L21 11.25A0.75 0.75 0 0 1 21 12.75L11.25 12.75A0.75 0.75 0 0 1 11.25 11.25Z"/></g><g data-rig-layer="5" style="transform-box:view-box;transform-origin:19.79% 84.38%"><path fill="currentColor" fill-rule="evenodd" d="M4.73 19.17L3.53 17.97A0.75 0.75 0 0 0 2.47 17.97A0.75 0.75 0 0 0 2.47 19.03L3.93 20.49A1.14 1.14 0 0 0 5.58 20.46L8.55 17.26A0.75 0.75 0 0 0 7.45 16.24L4.73 19.17Z"/></g><g data-rig-layer="6" style="transform-box:view-box;transform-origin:66.67% 77.08%"><path fill="currentColor" d="M11.25 17.75L21 17.75A0.75 0.75 0 0 1 21 19.25L11.25 19.25A0.75 0.75 0 0 1 11.25 17.75Z"/></g>',
      mass: [
        [12, 12, 0],
        [5.54, 5.6, 12.36],
        [16.12, 5.5, 16.39],
        [5.54, 12.1, 12.36],
        [16.13, 12, 16.39],
        [5.54, 18.6, 12.36],
        [16.13, 18.5, 16.39],
      ],
    },
  },
  motion: {
    ms: 1000,
    sound: [
      { m: 'tick', t: 0.16, v: 0.7, p: 1.1 },
      { m: 'tick', t: 0.26, v: 0.45, p: 1.15 },
      { m: 'tick', t: 0.36, v: 0.45, p: 1.2 },
    ],
    outline: [
      [-1, 12, 12, {}],
      [
        -1,
        4.75,
        7.25,
        {
          r: { push: [[-12, 0.07, 0.24]], spring: [7, 0.45] },
          s: {
            push: [
              [-0.3, 0.04, 0.11],
              [0.4, 0.09, 0.24],
            ],
            spring: [8, 0.4],
          },
        },
      ],
      [-1, 16, 5.5, { x: { push: [[0.9, 0.08, 0.28]], spring: [7, 0.5] } }],
      [
        -1,
        4.75,
        13.75,
        {
          r: { push: [[-12, 0.17, 0.34]], spring: [7, 0.45] },
          s: {
            push: [
              [-0.3, 0.14, 0.21],
              [0.4, 0.19, 0.34],
            ],
            spring: [8, 0.4],
          },
        },
      ],
      [-1, 16, 12, { x: { push: [[0.9, 0.18, 0.38]], spring: [7, 0.5] } }],
      [
        -1,
        4.75,
        20.25,
        {
          r: { push: [[-12, 0.27, 0.44]], spring: [7, 0.45] },
          s: {
            push: [
              [-0.3, 0.24, 0.31],
              [0.4, 0.29, 0.44],
            ],
            spring: [8, 0.4],
          },
        },
      ],
      [-1, 16, 18.5, { x: { push: [[0.9, 0.28, 0.48]], spring: [7, 0.5] } }],
    ],
    dir: [0, 1],
  },
})
export default TaskList
