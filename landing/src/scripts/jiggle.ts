// Plays every [data-jigg] icon when the link or button around it is hovered or
// focused, like the app. No sound; jiggicons respects reduced motion. Each
// icon's motion loads on its own, so the page only fetches the ones it shows.
import { bindTrigger, play, type JiggiconData } from 'jiggicons'

const loaders = import.meta.glob<{ default: JiggiconData }>(['../jiggicons/*.ts', '!../jiggicons/index.ts'])
const byName = Object.fromEntries(
  Object.entries(loaders).map(([path, load]) => [
    // arrow-right.ts → arrowRight, the names JiggIcon writes to data-jigg.
    path.slice(path.lastIndexOf('/') + 1, -3).replace(/-(\w)/g, (_, c: string) => c.toUpperCase()),
    load,
  ]),
)

for (const svg of document.querySelectorAll<SVGSVGElement>('svg[data-jigg]')) {
  const load = byName[svg.dataset.jigg!]
  if (!load) continue
  bindTrigger(svg, 'hover', () => {
    load().then((module) => play(svg, module.default))
  })
}
