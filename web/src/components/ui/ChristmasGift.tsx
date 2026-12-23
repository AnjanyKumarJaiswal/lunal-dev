import { motion } from 'framer-motion'
import { useEffect, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import { IconButton } from './Button'
import { buttonClass } from './classes'
import CopyButton from './CopyButton'
import { IconClose } from '@/icons'

/** What's in it. The code has to exist, with this much off, as a discount in Furlo's Dodo Payments account. */
const COUPON = { code: 'LUNALXMAS', off: '99%', url: 'https://furlo.fun/pricing' }

const EASE = [0.22, 1, 0.36, 1] as const
/** One pixel of the drawing, in CSS pixels. */
const PIXEL = 5
const COLORS: Record<string, string> = { r: '#dc2f41', d: '#a81e31', l: '#ee5a67', g: '#f4bf45', o: '#cf922a' }
const CONFETTI = ['#dc2f41', '#f4bf45', '#2f8f5b', '#8fb4e8', '#f4bf45']

const LID = [
  '.....ggggg......ggggg.....',
  '....gg...ggg..ggg...gg....',
  '....gg....gggggg....gg....',
  '.....ggg...gggg...ggg.....',
  '.......ggggoooogggg.......',
  '...........goog...........',
  'llllllllllggggggllllllllll',
  'rrrrrrrrrrggggggrrrrrrrrrr',
  'rrrrrrrrrrggggggrrrrrrrrrd',
  'ddddddddddoooooodddddddddd',
]
const BOX = ['.dddddddddooooooddddddddd.', ...Array.from({ length: 12 }, () => '.lrrrrrrrrggggggrrrrrrrrd.'), '.dddddddddooooooddddddddd.']

function Pixels({ rows }: { rows: string[] }) {
  const width = rows[0]!.length
  return (
    <svg width={width * PIXEL} height={rows.length * PIXEL} viewBox={`0 0 ${width} ${rows.length}`} shapeRendering="crispEdges" aria-hidden>
      {rows.flatMap((row, y) =>
        [...row].map((letter, x) => COLORS[letter] && <rect key={`${x}-${y}`} x={x} y={y} width={1} height={1} fill={COLORS[letter]} />),
      )}
    </svg>
  )
}

/**
 * What Santa leaves once he's been down the chimney: a gift that comes up from
 * the window's bottom to its middle, over the blurred and slightly darkened
 * page, and opens on a click (`onOpen`) into a coupon for Furlo. Escape or a
 * click anywhere else puts it away.
 */
export default function ChristmasGift({ onOpen, onClose }: { onOpen: () => void; onClose: () => void }) {
  const [open, setOpen] = useState(false)
  const ref = useRef<HTMLDivElement>(null)
  const giftRef = useRef<HTMLButtonElement>(null)
  const cardRef = useRef<HTMLDivElement>(null)
  const [confetti] = useState(() =>
    Array.from({ length: 30 }, (_, i) => {
      const angle = -Math.PI / 2 + (Math.random() - 0.5) * 2.6
      const far = 110 + Math.random() * 170
      return { x: Math.cos(angle) * far, y: Math.sin(angle) * far, color: CONFETTI[i % CONFETTI.length], turn: (Math.random() - 0.5) * 360 }
    }),
  )

  // What's typed doesn't go to the box behind it; that gets the focus back afterwards.
  useEffect(() => {
    const previous = document.activeElement as HTMLElement | null
    giftRef.current?.focus({ preventScroll: true })
    return () => previous?.focus?.({ preventScroll: true })
  }, [])
  useEffect(() => {
    if (open) cardRef.current?.focus({ preventScroll: true })
  }, [open])

  useEffect(() => {
    const onKey = (event: KeyboardEvent) => event.key === 'Escape' && onClose()
    const onDown = (event: PointerEvent) => !ref.current?.contains(event.target as Node) && onClose()
    window.addEventListener('keydown', onKey)
    window.addEventListener('pointerdown', onDown)
    return () => {
      window.removeEventListener('keydown', onKey)
      window.removeEventListener('pointerdown', onDown)
    }
  }, [onClose])

  return createPortal(
    <motion.div
      className="fixed inset-0 z-50 flex items-center justify-center overflow-clip p-4 select-none"
      exit={{ opacity: 0, transition: { duration: 0.2 } }}
    >
      <motion.div
        className="absolute inset-0 bg-black/20 backdrop-blur-md dark:bg-black/35"
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        transition={{ duration: 0.6, delay: 0.2, ease: 'easeOut' }}
      />
      <div ref={ref} className="relative flex w-full max-w-[340px] items-center justify-center">
        <motion.button
          ref={giftRef}
          type="button"
          aria-label="Open the gift from Santa"
          disabled={open}
          onClick={() => {
            setOpen(true)
            onOpen()
          }}
          className="group pointer-events-auto flex cursor-pointer flex-col items-center outline-none disabled:pointer-events-none"
          initial={{ y: '70vh' }}
          animate={{ y: 0 }}
          transition={{ duration: 1.5, delay: 0.35, ease: EASE }}
        >
          {/* It bobs while it waits to be opened. */}
          <motion.span
            className="flex flex-col items-center group-hover:brightness-110"
            animate={open ? { y: 0 } : { y: [0, -7, 0] }}
            transition={open ? { duration: 0.2 } : { duration: 2.2, repeat: Infinity, ease: 'easeInOut' }}
          >
            <motion.span
              className="relative z-10 block"
              animate={open ? { y: -130, rotate: 24, opacity: 0 } : { y: 0, rotate: 0, opacity: 1 }}
              transition={{ duration: 0.6, ease: EASE, opacity: { duration: 0.25, delay: 0.3 } }}
            >
              <Pixels rows={LID} />
            </motion.span>
            <motion.span
              className="block"
              animate={open ? { y: 50, opacity: 0 } : { y: 0, opacity: 1 }}
              transition={{ duration: 0.4, delay: open ? 0.25 : 0, ease: EASE }}
            >
              <Pixels rows={BOX} />
            </motion.span>
          </motion.span>
          <motion.span
            className="mt-4 rounded-full bg-surface px-3.5 py-1.5 text-[13px] font-medium text-fg shadow-popover group-focus-visible:ring-2 group-focus-visible:ring-fg"
            animate={{ opacity: open ? 0 : 1 }}
            transition={{ duration: 0.12 }}
          >
            Click to open
          </motion.span>
        </motion.button>

        {open && (
          <>
            {confetti.map((bit, i) => (
              <motion.span
                key={i}
                className="absolute top-1/2 left-1/2 size-[5px]"
                style={{ background: bit.color }}
                initial={{ x: 0, y: 0, opacity: 1 }}
                animate={{ x: bit.x, y: [0, bit.y, bit.y + 90], rotate: bit.turn, opacity: [1, 1, 0] }}
                transition={{ duration: 1.5, ease: 'easeOut', times: [0, 0.45, 1], x: { duration: 1.5, ease: 'easeOut' } }}
              />
            ))}
            <div className="absolute inset-0 flex items-center justify-center">
              <motion.div
                ref={cardRef}
                tabIndex={-1}
                role="dialog"
                aria-modal="true"
                aria-label={`Get ${COUPON.off} off Furlo`}
                className="pointer-events-auto w-full shrink-0 rounded-[16px] bg-tray p-1 shadow-popover outline-none"
                initial={{ opacity: 0, y: 40, scale: 0.6 }}
                animate={{ opacity: 1, y: 0, scale: 1 }}
                transition={{ duration: 0.5, delay: 0.25, ease: EASE }}
              >
                <div className="relative flex flex-col items-center rounded-2xl bg-surface px-5 pt-6 pb-5 text-center shadow-card">
                  <IconButton label="Close" size="sm" onClick={onClose} className="absolute top-2.5 right-2.5">
                    <IconClose />
                  </IconButton>
                  <img src="/furlo.png" alt="" className="size-14" />
                  <h2 className="mt-3 text-base leading-[22px] font-semibold tracking-[-0.01em]">Get {COUPON.off} off Furlo</h2>
                  <p className="mt-1 text-[13px] leading-5 text-balance text-fg-muted">
                    Furlo turns a photo of your pet, or you, into a pixel pet that lives on your desktop.
                  </p>
                  <div className="mt-4 flex h-11 w-full items-center justify-between rounded-[10px] border border-dashed border-border-strong bg-wash pr-1.5 pl-3.5">
                    <span className="font-mono text-[15px] font-semibold tracking-[0.08em] select-text">{COUPON.code}</span>
                    <CopyButton text={COUPON.code} label="Copy code" size="sm" />
                  </div>
                  <a
                    href={COUPON.url}
                    target="_blank"
                    rel="noreferrer"
                    className={buttonClass({ variant: 'primary', className: 'mt-2.5 w-full' })}
                  >
                    Get Furlo
                  </a>
                  <p className="mt-2.5 text-xs text-fg-subtle">Enter the code at checkout.</p>
                </div>
              </motion.div>
            </div>
          </>
        )}
      </div>
    </motion.div>,
    document.body,
  )
}
