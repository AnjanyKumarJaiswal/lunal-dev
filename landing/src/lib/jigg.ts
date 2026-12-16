// Jiggicons (paid set, licensed to the repo owner; the same set the web app uses).
// Added as plain data with
//   npx jiggicons add <name> --format ts --variants outline --dir src/jiggicons
// Outline only, to match the app. Brand marks (GitHub, Discord, agents,
// providers, platforms) stay as they are.
import { markupOf } from 'jiggicons'
import * as icons from '../jiggicons'

export { icons }
export type JiggName = keyof typeof icons

/** An icon's inner SVG markup (its own fill, stroke and 1.5px line), for a 24×24 <svg>. */
export const jigg = (name: JiggName) => markupOf(icons[name], 'outline')
