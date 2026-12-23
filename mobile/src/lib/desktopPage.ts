/**
 * The page the desktop is shown in. The viewer is in a frame, as web has it:
 * that's when it reports its connection. The frame can run its own scripts and
 * nothing more: it can't take the page over.
 *
 * From the app: `turn(on)` lays the desktop along the phone, to be held
 * sideways; `move(on)` puts a sheet over it that takes the touches, to pinch and
 * drag (off, they're the desktop's again, at the size it was left at); `fit()`.
 * To the app: the viewer's connection, and `zoom` with how large it is.
 */
export const desktopPage = (url: string) => {
  const quoted = (text: string) => JSON.stringify(text).replaceAll('<', '\\u003c')
  return `<!doctype html><meta name="viewport" content="width=device-width,initial-scale=1,maximum-scale=1,user-scalable=no">
<style>html,body{margin:0;height:100%;overflow:hidden;background:#000}
#stage{position:absolute;top:0;left:0;width:100%;height:100%;overflow:hidden}
.turned #stage{width:100vh;height:100vw;transform-origin:0 0;transform:translateX(100vw) rotate(90deg)}
iframe{position:absolute;top:0;left:0;width:100%;height:100%;border:0;transform-origin:0 0}
#sheet{position:absolute;inset:0;display:none;touch-action:none}.moving #sheet{display:block}</style>
<body><div id="stage"></div><div id="sheet"></div><script>
const say = (action, value) => window.ReactNativeWebView && window.ReactNativeWebView.postMessage(JSON.stringify({ action, value }))
const sheet = document.getElementById('sheet')
const frame = document.createElement('iframe')
frame.sandbox = 'allow-scripts allow-same-origin allow-forms'
frame.allow = 'clipboard-read; clipboard-write'
frame.src = ${quoted(url)}
document.getElementById('stage').append(frame)
window.addEventListener('message', (event) => {
  if (event.source !== frame.contentWindow || event.origin !== ${quoted(new URL(url).origin)}) return
  const { action, value } = event.data || {}
  if (action === 'connection_state' || action === 'disconnectrx') say(action, value)
})

const MOST = 5
let turned = false, scale = 1, x = 0, y = 0
const size = () => (turned ? [innerHeight, innerWidth] : [innerWidth, innerHeight])
const place = (nextScale, nextX, nextY) => {
  const [width, height] = size()
  scale = Math.min(MOST, Math.max(1, nextScale))
  x = Math.min(0, Math.max(width - width * scale, nextX))
  y = Math.min(0, Math.max(height - height * scale, nextY))
  frame.style.transform = scale === 1 ? '' : 'translate(' + x + 'px,' + y + 'px) scale(' + scale + ')'
}
/** Resized around a point that stays where it is, then moved by how far the point went. */
const zoom = (next, from, to) => {
  const scaled = Math.min(MOST, Math.max(1, next))
  place(scaled, to[0] - ((from[0] - x) * scaled) / scale, to[1] - ((from[1] - y) * scaled) / scale)
}
const told = () => say('zoom', Math.round(scale * 100) / 100)

const fingers = new Map()
const at = (event) => (turned ? [event.clientY, innerWidth - event.clientX] : [event.clientX, event.clientY])
const spread = () => {
  const [a, b = a] = [...fingers.values()]
  return { middle: [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2], apart: Math.hypot(a[0] - b[0], a[1] - b[1]) }
}
let tapped = 0, tappedAt = [0, 0]
sheet.addEventListener('pointerdown', (event) => {
  if (fingers.size < 2) fingers.set(event.pointerId, at(event))
})
sheet.addEventListener('pointermove', (event) => {
  if (!fingers.has(event.pointerId)) return
  const before = spread()
  fingers.set(event.pointerId, at(event))
  const after = spread()
  if (Math.hypot(after.middle[0] - before.middle[0], after.middle[1] - before.middle[1]) > 3) tapped = 0
  zoom(before.apart > 0 ? (scale * after.apart) / before.apart : scale, before.middle, after.middle)
})
const lift = (event) => {
  if (!fingers.delete(event.pointerId) || fingers.size) return
  // Twice in one place: in, or all of it again.
  const point = at(event), now = Date.now()
  if (event.type === 'pointerup' && now - tapped < 320 && Math.hypot(point[0] - tappedAt[0], point[1] - tappedAt[1]) < 30) {
    zoom(scale > 1.05 ? 1 : 2.5, point, point)
    tapped = 0
  } else {
    tapped = now
    tappedAt = point
  }
  told()
}
sheet.addEventListener('pointerup', lift)
sheet.addEventListener('pointercancel', lift)
sheet.addEventListener('touchmove', (event) => event.preventDefault(), { passive: false })
window.addEventListener('resize', () => place(scale, x, y))

window.fit = () => { place(1, 0, 0); told() }
window.turn = (on) => { turned = on; document.body.classList.toggle('turned', on); window.fit() }
window.move = (on) => {
  fingers.clear()
  document.body.classList.toggle('moving', on)
  // Straight in, so there's something to move.
  if (on && scale === 1) { const [width, height] = size(); zoom(2, [width / 2, height / 2], [width / 2, height / 2]); told() }
}
</script>`
}
