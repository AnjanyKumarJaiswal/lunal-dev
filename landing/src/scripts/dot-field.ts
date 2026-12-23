/*
 * The app's dot field (web/src/components/ui/DotField.tsx), without React.
 * Flowing noise thresholded against a 4×4 ordered dither on a coarse grid, so
 * it reads as printed dots. A lens follows the cursor and a click sends a ring
 * out. Draws every <canvas data-dot-field> on the page, in its CSS color;
 * `data-fade="0.5"` fades the bottom half out.
 */

const CELL = 3
const FPS = 24
const SCALE = 0.021
const SPEED = 0.00018
const BEND = 1.4
const DENSITY = 0.1
const CONTRAST = 2.6
const HALO = 0.08
const HALO_ALPHA = 0.3
const STEP = 4
const GLOW_RADIUS = 29
const GLOW = 0.16
const LENS = 9
const RING_SPEED = 170
const RING_WIDTH = 7
const RING_LIFE = 1250
const RING_SHOVE = 10
const RING_FILL = 0.35
const MAX_RINGS = 6
const CONTROLS = 'a, button, input, textarea, select, summary, label, [role="button"]'

const ORDER = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5].map((v) => (v + 0.5) / 16)

const lattice = (x: number, y: number, z: number) => {
  let n = (x * 1619 + y * 31337 + z * 6971) | 0
  n = Math.imul(n ^ (n >>> 15), 0x2c1b3c6d)
  n = Math.imul(n ^ (n >>> 12), 0x297a2d39)
  return ((n ^ (n >>> 15)) >>> 0) / 4294967296
}
const ease = (t: number) => t * t * (3 - 2 * t)
const mix = (a: number, b: number, t: number) => a + (b - a) * t

const valueNoise = (x: number, y: number, z: number) => {
  const x0 = Math.floor(x)
  const y0 = Math.floor(y)
  const z0 = Math.floor(z)
  const u = ease(x - x0)
  const v = ease(y - y0)
  const w = ease(z - z0)
  const layer = (zi: number) =>
    mix(mix(lattice(x0, y0, zi), lattice(x0 + 1, y0, zi), u), mix(lattice(x0, y0 + 1, zi), lattice(x0 + 1, y0 + 1, zi), u), v)
  return mix(layer(z0), layer(z0 + 1), w)
}

const fieldAt = (x: number, y: number, t: number) => {
  const sx = (x * 0.94 + y * 0.34) * SCALE
  const sy = (y * 0.94 - x * 0.34) * SCALE
  const bend = (valueNoise(sx * 0.5, sy * 0.5, t * 0.6) - 0.5) * BEND
  const n = valueNoise(sx + bend, sy - bend, t) * 0.75 + valueNoise(sx * 2.3, sy * 2.3, t * 1.4) * 0.25
  return (n - 0.5) * CONTRAST + DENSITY
}

const readColor = (canvas: HTMLCanvasElement): [number, number, number] => {
  const match = getComputedStyle(canvas).color.match(/[\d.]+/g)
  return match ? [Number(match[0]), Number(match[1]), Number(match[2])] : [225, 75, 125]
}

function start(canvas: HTMLCanvasElement) {
  const ctx = canvas.getContext('2d')
  if (!ctx) return
  const fade = Number(canvas.dataset.fade ?? 0)
  const still = window.matchMedia('(prefers-reduced-motion: reduce)')
  let image: ImageData | null = null
  let samples = new Float32Array(0)
  let columns = 0
  let color = readColor(canvas)
  let last = 0
  // Start somewhere other than the app's own first frame.
  let time = 40000
  let onScreen = true
  // The frame loop runs only while the canvas is on screen and the tab is shown.
  let frame = 0
  const cursor = { x: 0, y: 0, lensX: 0, lensY: 0, inside: false, strength: 0 }
  let rings: { x: number; y: number; start: number }[] = []

  const resize = () => {
    const { width, height } = canvas.getBoundingClientRect()
    canvas.width = Math.max(1, Math.ceil(width / CELL))
    canvas.height = Math.max(1, Math.ceil(height / CELL))
    image = ctx.createImageData(canvas.width, canvas.height)
    columns = Math.ceil(canvas.width / STEP) + 2
    samples = new Float32Array(columns * (Math.ceil(canvas.height / STEP) + 2))
    draw()
  }

  const draw = () => {
    if (!image) return
    const { width, height } = canvas
    const data = image.data
    const t = time * SPEED
    const glow = cursor.strength
    const now = performance.now()
    const waves = rings.map((ring) => ({
      x: ring.x,
      y: ring.y,
      radius: ((now - ring.start) / 1000) * RING_SPEED,
      left: 1 - (now - ring.start) / RING_LIFE,
    }))
    const [r, g, b] = color
    const rows = samples.length / columns
    for (let row = 0; row < rows; row++)
      for (let col = 0; col < columns; col++) samples[row * columns + col] = fieldAt(col * STEP, row * STEP, t)
    const fieldNear = (x: number, y: number) => {
      const fx = Math.min(Math.max(x, 0), (columns - 2) * STEP) / STEP
      const fy = Math.min(Math.max(y, 0), (rows - 2) * STEP) / STEP
      const col = Math.floor(fx)
      const row = Math.floor(fy)
      const i0 = row * columns + col
      return mix(mix(samples[i0]!, samples[i0 + 1]!, fx - col), mix(samples[i0 + columns]!, samples[i0 + columns + 1]!, fx - col), fy - row)
    }
    const fadeStart = height * (1 - fade)
    for (let y = 0; y < height; y++) {
      const shade = y < fadeStart ? 1 : 1 - ease(Math.min(1, (y - fadeStart) / (height * fade)))
      for (let x = 0; x < width; x++) {
        let sx = x
        let sy = y
        let lift = 0
        let lit = 0
        if (glow > 0.01) {
          const dx = x - cursor.lensX
          const dy = y - cursor.lensY
          const distance = Math.sqrt(dx * dx + dy * dy)
          if (distance < GLOW_RADIUS) {
            const near = 1 - distance / GLOW_RADIUS
            const pull = near * near * glow
            if (distance > 0.001) {
              sx += (dx / distance) * LENS * pull
              sy += (dy / distance) * LENS * pull
            }
            lift += GLOW * pull
            lit = pull
          }
        }
        for (const wave of waves) {
          const dx = x - wave.x
          const dy = y - wave.y
          const distance = Math.sqrt(dx * dx + dy * dy)
          const band = 1 - Math.abs(distance - wave.radius) / RING_WIDTH
          if (band <= 0 || distance < 0.001) continue
          const push = band * band * wave.left
          sx -= (dx / distance) * RING_SHOVE * push
          sy -= (dy / distance) * RING_SHOVE * push
          lift += RING_FILL * push
        }
        const level = (fieldNear(sx, sy) + lift) * shade
        const threshold = ORDER[(y & 3) * 4 + (x & 3)]!
        const faint = HALO_ALPHA + (1 - HALO_ALPHA) * lit
        const i = (y * width + x) * 4
        data[i] = r
        data[i + 1] = g
        data[i + 2] = b
        data[i + 3] = level > threshold ? 255 : level > threshold - HALO ? 255 * faint * shade : 0
      }
    }
    ctx.putImageData(image, 0, 0)
  }

  const tick = (now: number) => {
    frame = requestAnimationFrame(tick)
    rings = rings.filter((ring) => now - ring.start < RING_LIFE)
    const target = cursor.inside ? 1 : 0
    const lensMoving = Math.abs(cursor.lensX - cursor.x) + Math.abs(cursor.lensY - cursor.y) > 0.05
    const active = rings.length > 0 || Math.abs(cursor.strength - target) > 0.01 || (cursor.strength > 0.01 && lensMoving)
    if (!active && now - last < 1000 / FPS) return
    const elapsed = last ? Math.min(now - last, 100) : 0
    last = now
    cursor.strength += (target - cursor.strength) * 0.15
    cursor.lensX += (cursor.x - cursor.lensX) * 0.25
    cursor.lensY += (cursor.y - cursor.lensY) * 0.25
    if (still.matches && !active) return
    if (!still.matches) time += elapsed
    draw()
  }

  window.addEventListener('pointermove', (event) => {
    if (event.pointerType === 'touch') return
    const box = canvas.getBoundingClientRect()
    const inside = event.clientX >= box.left && event.clientX <= box.right && event.clientY >= box.top && event.clientY <= box.bottom
    cursor.x = (event.clientX - box.left) / CELL
    cursor.y = (event.clientY - box.top) / CELL
    if (inside && !cursor.inside) {
      cursor.lensX = cursor.x
      cursor.lensY = cursor.y
    }
    cursor.inside = inside
  })
  document.addEventListener('pointerleave', () => (cursor.inside = false))
  window.addEventListener('pointerdown', (event) => {
    if (event.button !== 0 || still.matches) return
    if (event.target instanceof Element && event.target.closest(CONTROLS)) return
    const box = canvas.getBoundingClientRect()
    if (event.clientX < box.left || event.clientX > box.right || event.clientY < box.top || event.clientY > box.bottom) return
    rings = [
      ...rings.slice(1 - MAX_RINGS),
      { x: (event.clientX - box.left) / CELL, y: (event.clientY - box.top) / CELL, start: performance.now() },
    ]
  })
  // Base.astro's theme script: the visitor's pick or the system's.
  window.addEventListener('themechange', () => {
    color = readColor(canvas)
    draw()
  })

  new ResizeObserver(resize).observe(canvas)
  // Off screen or in a hidden tab, stop asking for frames at all. Coming back,
  // start the clock afresh (last = 0) so the field doesn't jump ahead by
  // however long it was away.
  const run = () => {
    const wanted = onScreen && !document.hidden
    if (wanted && !frame) {
      last = 0
      frame = requestAnimationFrame(tick)
    } else if (!wanted && frame) {
      cancelAnimationFrame(frame)
      frame = 0
    }
  }
  new IntersectionObserver(([entry]) => {
    onScreen = !!entry?.isIntersecting
    run()
  }).observe(canvas)
  document.addEventListener('visibilitychange', run)
  run()
}

document.querySelectorAll<HTMLCanvasElement>('canvas[data-dot-field]').forEach(start)
