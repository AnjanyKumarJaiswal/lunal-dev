/*
 * Santa, his sleigh, the reindeer and a chimney for the Christmas background,
 * drawn as pixels: one letter is one pixel, a dot is nothing. They face right.
 */

const COLORS: Record<string, string> = {
  R: '#dc2f41',
  D: '#a81e30',
  W: '#ffffff',
  w: '#d9e2ee',
  S: '#f3c9a5',
  P: '#e99a86',
  E: '#1d1d22',
  B: '#26262c',
  G: '#f4bf45',
  g: '#c98f22',
  K: '#a8753f',
  k: '#80552b',
  M: '#2f8f5b',
  b: '#9a6644',
  d: '#724a30',
  t: '#d3a77e',
  a: '#c79f6d',
  N: '#ff4040',
}

/** The sleigh with the sack in it. Santa sits behind its side, which hides his legs. */
const SLEIGH = [
  '....KK............................',
  '...KkkK...........................',
  '..KKKKKK..........................',
  '..KKKKKKK.........................',
  '.KKKKKKKKK........................',
  '.KKKkKKKK.........................',
  '.KKKKkKKK.........................',
  'GGKKKKKKK.....................GGG.',
  'GRRKKKKKK....................GRRRG',
  'GRRRKKKK....................GRR.RG',
  '.GRRRRRRRRRRRRRRRRRRRR.....GRRR.G.',
  '.GRRRRRRRRRRRRRRRRRRRRRRRRRRRRR...',
  '..GGGGGGGGGGGGGGGGGGGGGGGGGGGR....',
  '..RRRRRRRRRRRRRRRRRRRRRRRRRRRD....',
  '..DRRRRGRRRRRGRRRRRGRRRRRGRRRD....',
  '...DRRRRRRRRRRRRRRRRRRRRRRRRD.....',
  '....DDDDDDDDDDDDDDDDDDDDDDDD......',
  '......g.......g.......g.......g...',
  '......g.......g.......g......gg...',
  '.gggggggggggggggggggggggggggggg...',
]

const SANTA = [
  '......RRR.....',
  '....RRRRRR....',
  '..WWRRRRRRR...',
  '..WWRRRRRRRR..',
  '...WWWWWWWWWW.',
  '....SSSSSSS...',
  '....SSSSESS...',
  '....WSPSSSSP..',
  '...WWWWWWWWW..',
  '...WWWWWWWWW..',
  '.RRRWWWWWWW...',
  'RRRRRWWWWWRR..',
  'RRRRRRWWWRRR..',
  'RRRRRRRRRRRR..',
  'RRRRRRRRRRRR..',
  'BBBBBBGGGBBB..',
  'RRRRRRRRRRRR..',
  'WWWWWWWWWWWW..',
  '.RRRR..RRRR...',
  '.RRRR..RRRR...',
  '.BBBB..BBBB...',
  '.BBBBB.BBBBB..',
]
/** His near arm, from the shoulder: holding the reins, and two of waving. */
const REINS = ['RR......', 'RRRRR...', '.RRRRWWM', '....RWWM']
const WAVE_UP = ['...MM', '...MM', '...WW', '..RRR', '.RRR.', 'RRR..', 'RR...']
const WAVE_OUT = ['....MM', '...WMM', '..RWW.', '.RRR..', 'RRR...', 'RR....']

const DEER = [
  '...............a...a..a.',
  '..............aa.a.a.aa.',
  '...............aaa.aaa..',
  '.................a.a....',
  '..............bb.a.a....',
  '...............bbbbbb...',
  '...............bbbbEbb..',
  '...............bbbbbbbb.',
  '...............bbbbbttNN',
  '..............bbbb.tttNN',
  '..............bbbb......',
  '.t...........bbbbb......',
  'tt..bbbbbbbbbRRRRR......',
  '.bbbbbbbbbbbbbRRGR......',
  '..bbbbbbbbbbbbbbGg......',
  '..bbbbbbbbbbbbbbb.......',
  '..bbbbbbbbbbbbbbb.......',
  '..bbbbttttttttbbb.......',
]
const STAND = [
  '..bbdd.......ddbb.......',
  '..bb.dd......dd.bb......',
  '..bb..d......dd.bb......',
  '...b..d......d..bb......',
  '...b..d......d...b......',
  '..EE.EE.....EE..EE......',
]
/** Legs reaching out, then gathered in. */
const GALLOP = [
  [
    '.bbbdd........ddbbb.....',
    'bbb.dd..........ddbbb...',
    'bb.dd.............ddbb..',
    'E.dd................dEE.',
    '..E..................E..',
  ],
  ['..bbbdd......ddbbb......', '....bbdd....dd.bb.......', '......bbd..dd.bb........', '.......EE..E..E.........'],
]

/** On a white page his white has a cool edge, or it couldn't be told from the page. */
const LIGHT_WHITE = '#f3f7fb'
const LIGHT_EDGE = '#b7c6da'

type Colors = Record<string, string>

const sprite = (rows: string[], dark: boolean, colors: Colors = COLORS) => {
  const canvas = document.createElement('canvas')
  canvas.width = Math.max(...rows.map((row) => row.length))
  canvas.height = rows.length
  const ctx = canvas.getContext('2d')!
  const empty = (x: number, y: number) => (rows[y]?.[x] ?? '.') === '.'
  rows.forEach((row, y) =>
    [...row].forEach((letter, x) => {
      const atEdge = empty(x - 1, y) || empty(x + 1, y) || empty(x, y - 1) || empty(x, y + 1)
      const color = letter === 'W' && !dark ? (atEdge ? LIGHT_EDGE : LIGHT_WHITE) : colors[letter]
      if (!color) return
      ctx.fillStyle = color
      ctx.fillRect(x, y, 1, 1)
    }),
  )
  return canvas
}

/** Bricks under a lip with snow on it: '1' and '2' are bricks, 'm' what's between them, 'L' the lip. */
const chimneyRows = () => {
  const rows = [
    '...WWWWWWWWW..WWWWWW....',
    '.WWWWWWWWWWWWWWWWWWWWWW.',
    'WWWWWWWWWWWWWWWWWWWWWWWW',
    'LWWWLLWWWWLLLLWWLLWWWWLL',
    'LLWLLLLWWLLLLLLWLLLWWLLL',
    'llllllllllllllllllllllll',
    '..mmmmmmmmmmmmmmmmmmmm..',
  ]
  for (let course = 0; course < 7; course++) {
    const bricks = Array.from({ length: 20 }, (_, x) => {
      const at = x + (course % 2 ? 3 : 0)
      return at % 6 === 5 ? 'm' : (Math.floor(at / 6) * 2 + course) % 5 === 0 ? '2' : '1'
    }).join('')
    rows.push(`..${bricks}..`, `..${bricks}..`, '..mmmmmmmmmmmmmmmmmmmm..')
  }
  return rows
}

/** Sizes, in pixels of the drawing. */
export const TEAM_HEIGHT = 26
export const SANTA_SIZE = { width: 13, height: SANTA.length }
export const CHIMNEY_SIZE = { width: 24, height: 28 }
/** Where he sits: from the runners' left end, and from the team's top. */
export const SEAT = { x: 9, y: 0 }

const DEER_X = 38
const DEER_STEP = 19
/** The far one of a pair, beside the near one. */
const FAR = { x: 6, y: -2 }
/** So many pairs; with none, one reindeer on its own. */
export const teamWidth = (pairs: number) => DEER_X + Math.max(0, pairs - 1) * DEER_STEP + 24 + (pairs ? FAR.x : 0)

export type SantaPose = 'reins' | 'wave' | 'none'

export const createSanta = (dark: boolean) => {
  // Only the leader's nose is red: the far one of the front pair, as it sticks out the furthest.
  // The far ones are in the near ones' shade.
  const plain = { ...COLORS, N: COLORS.d! }
  const shaded = { ...plain, b: '#7b5036', d: '#5b3b26', t: '#a98463', a: '#a08056', R: '#b02534' }
  const deer = (colors: Colors) => ({
    stand: sprite([...DEER, ...STAND], dark, colors),
    gallop: GALLOP.map((legs) => sprite([...DEER, ...legs], dark, colors)),
  })
  const herd = {
    alone: deer(COLORS),
    near: deer(plain),
    far: deer(shaded),
    leader: deer({ ...shaded, N: COLORS.N! }),
  }
  const sleigh = sprite(SLEIGH, dark)
  const body = sprite(SANTA, dark)
  const arms = { reins: sprite(REINS, dark), up: sprite(WAVE_UP, dark), out: sprite(WAVE_OUT, dark) }
  const bricks = sprite(chimneyRows(), dark, { ...COLORS, 1: '#a9493b', 2: '#c05a48', m: '#6e2c25', L: '#8d3b30', l: '#5a241e' })

  /** Santa from his hat's top left. */
  const santa = (ctx: CanvasRenderingContext2D, pose: SantaPose, time: number) => {
    ctx.imageSmoothingEnabled = false
    ctx.drawImage(body, 0, 0)
    if (pose === 'wave') {
      const up = Math.floor(time / 260) % 2 === 0
      ctx.drawImage(up ? arms.up : arms.out, 10, up ? 6 : 7)
    } else if (pose === 'reins') ctx.drawImage(arms.reins, 8, 11)
  }

  /** The sleigh and its reindeer, from the runners' left end up. `rider`: Santa in it (at `riderAt` while he's getting in), or null while he's out. */
  const team = (
    ctx: CanvasRenderingContext2D,
    options: { pairs: number; flying: boolean; rider: SantaPose | null; riderAt?: { x: number; y: number }; time: number },
  ) => {
    const { pairs, flying, rider, riderAt, time } = options
    ctx.imageSmoothingEnabled = false
    const top = -TEAM_HEIGHT
    // Each a step behind the one before it.
    const place = (i: number, far: boolean) => {
      const step = (Math.floor(time / 170) + i + (far ? 1 : 0)) % 2
      const kind = far ? (i === pairs - 1 ? herd.leader : herd.far) : pairs ? herd.near : herd.alone
      const image = flying ? kind.gallop[step]! : kind.stand
      return { image, x: DEER_X + i * DEER_STEP + (far ? FAR.x : 0), y: (flying ? top - 1 - step : -image.height) + (far ? FAR.y : 0) }
    }
    const row = Array.from({ length: Math.max(1, pairs) }, (_, i) => i)
    for (const i of row.slice(0, pairs)) {
      const { image, x, y } = place(i, true)
      ctx.drawImage(image, x, y)
    }
    // The reins, from his mitten (or the sleigh, when he isn't holding them) to each collar.
    ctx.strokeStyle = COLORS.g!
    ctx.lineWidth = 0.6
    ctx.beginPath()
    ctx.moveTo(rider === 'reins' ? 24 : 31, top + 14.5)
    for (const i of row) {
      const { x, y } = place(i, false)
      if (i === 0) ctx.quadraticCurveTo(38, top + 19, x + 14, y + 13)
      else ctx.lineTo(x + 14, y + 13)
    }
    ctx.stroke()
    for (const i of row) {
      const { image, x, y } = place(i, false)
      ctx.drawImage(image, x, y)
    }
    if (rider) {
      ctx.save()
      ctx.translate(riderAt?.x ?? SEAT.x, riderAt?.y ?? top + SEAT.y)
      santa(ctx, rider, time)
      ctx.restore()
    }
    ctx.drawImage(sleigh, 0, -sleigh.height)
    // His hand is in front of the sleigh's side.
    if (rider === 'reins') ctx.drawImage(arms.reins, SEAT.x + 8, top + 11)
  }

  /** The chimney, from its foot's left end up. */
  const chimney = (ctx: CanvasRenderingContext2D) => {
    ctx.imageSmoothingEnabled = false
    ctx.drawImage(bricks, 0, -bricks.height)
  }

  return { santa, team, chimney }
}
