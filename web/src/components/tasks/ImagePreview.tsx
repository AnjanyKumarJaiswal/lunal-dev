import { useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react'
import { IconAdd, IconMinus } from '@/icons'

const MIN_SCALE = 0.05
const MAX_SCALE = 32
/** Each + / − press. */
const STEP = 1.25
/** Space kept around the image when fitting it. */
const PADDING = 24

const clamp = (scale: number) => Math.min(MAX_SCALE, Math.max(MIN_SCALE, scale))

/**
 * An image you can zoom and pan: fits the panel to start; pinch, Cmd/Ctrl +
 * scroll, the toolbar, or + / − / 0 zoom; drag pans; a click toggles between
 * fit and 2×.
 */
export default function ImagePreview({ url, alt }: { url: string; alt: string }) {
  const viewportRef = useRef<HTMLDivElement>(null)
  const imageRef = useRef<HTMLImageElement>(null)
  const [natural, setNatural] = useState<{ width: number; height: number } | null>(null)
  const [failed, setFailed] = useState(false)
  /** null: fit the panel. */
  const [zoom, setZoom] = useState<number | null>(null)
  const [fitScale, setFitScale] = useState(1)
  const [viewSize, setViewSize] = useState({ width: 0, height: 0 })
  /** Keeps the point under the cursor still while zooming: image fraction + viewport position. */
  const anchor = useRef<{ fx: number; fy: number; x: number; y: number } | null>(null)
  const drag = useRef<{ x: number; y: number; left: number; top: number; moved: boolean; onImage: boolean } | null>(
    null,
  )

  const scale = zoom ?? fitScale

  // Fit: as large as the panel allows, but never blown up past actual size.
  useLayoutEffect(() => {
    const viewport = viewportRef.current
    if (!viewport || !natural) return
    const measure = () => {
      setViewSize({ width: viewport.clientWidth, height: viewport.clientHeight })
      const width = viewport.clientWidth - PADDING * 2
      const height = viewport.clientHeight - PADDING * 2
      setFitScale(clamp(Math.min(1, width / natural.width, height / natural.height)))
    }
    measure()
    const observer = new ResizeObserver(measure)
    observer.observe(viewport)
    return () => observer.disconnect()
  }, [natural])

  /** Zooms to `next`, keeping the image point under (x, y) in the viewport where it is. */
  const zoomTo = useCallback(
    (next: number | null, at?: { x: number; y: number }) => {
      const viewport = viewportRef.current
      const image = imageRef.current
      if (viewport && image) {
        const box = image.getBoundingClientRect()
        const view = viewport.getBoundingClientRect()
        const x = at?.x ?? view.left + view.width / 2
        const y = at?.y ?? view.top + view.height / 2
        anchor.current = {
          fx: Math.min(1, Math.max(0, (x - box.left) / box.width)),
          fy: Math.min(1, Math.max(0, (y - box.top) / box.height)),
          x: x - view.left,
          y: y - view.top,
        }
      }
      setZoom(next === null ? null : clamp(next))
    },
    [],
  )

  // After a zoom, scroll so the anchored point is back under the cursor.
  useLayoutEffect(() => {
    const viewport = viewportRef.current
    const image = imageRef.current
    const point = anchor.current
    if (!viewport || !image || !point) return
    anchor.current = null
    const box = image.getBoundingClientRect()
    const view = viewport.getBoundingClientRect()
    viewport.scrollLeft += box.left + point.fx * box.width - (view.left + point.x)
    viewport.scrollTop += box.top + point.fy * box.height - (view.top + point.y)
  }, [scale])

  // Pinch (which browsers report as Ctrl + wheel) and Cmd/Ctrl + scroll zoom.
  // Needs a non-passive listener to stop the page from zooming instead.
  useEffect(() => {
    const viewport = viewportRef.current
    if (!viewport) return
    const onWheel = (event: WheelEvent) => {
      if (!event.ctrlKey && !event.metaKey) return
      event.preventDefault()
      // Trackpad pinches send small deltas, mouse wheels big ones: cap each step.
      const delta = Math.max(-50, Math.min(50, event.deltaY))
      zoomTo(scale * Math.exp(-delta * 0.01), { x: event.clientX, y: event.clientY })
    }
    viewport.addEventListener('wheel', onWheel, { passive: false })
    return () => viewport.removeEventListener('wheel', onWheel)
  }, [scale, zoomTo])

  if (failed) return <p className="px-4 py-10 text-center text-sm text-fg-muted">This image couldn't be displayed.</p>

  const onKeyDown = (event: React.KeyboardEvent) => {
    if (event.metaKey || event.ctrlKey || event.altKey) return
    if (event.key === '+' || event.key === '=') zoomTo(scale * STEP)
    else if (event.key === '-' || event.key === '_') zoomTo(scale / STEP)
    else if (event.key === '0') zoomTo(null)
    else if (event.key === '1') zoomTo(1)
    else return
    event.preventDefault()
  }

  const onPointerDown = (event: React.PointerEvent) => {
    if (event.button !== 0) return
    const viewport = viewportRef.current!
    drag.current = {
      x: event.clientX,
      y: event.clientY,
      left: viewport.scrollLeft,
      top: viewport.scrollTop,
      moved: false,
      // Pointer capture retargets later events to the viewport, so remember this now.
      onImage: event.target === imageRef.current,
    }
    viewport.setPointerCapture(event.pointerId)
  }
  const onPointerMove = (event: React.PointerEvent) => {
    const start = drag.current
    if (!start) return
    const dx = event.clientX - start.x
    const dy = event.clientY - start.y
    if (Math.abs(dx) + Math.abs(dy) > 3) start.moved = true
    const viewport = viewportRef.current!
    viewport.scrollLeft = start.left - dx
    viewport.scrollTop = start.top - dy
  }
  const onPointerUp = (event: React.PointerEvent) => {
    const start = drag.current
    drag.current = null
    if (!start || start.moved || !start.onImage) return
    // A click on the image: fit ⇄ 2× (or actual size, if that's bigger), at the click.
    const zoomedIn = zoom !== null && zoom > fitScale
    zoomTo(zoomedIn ? null : Math.max(1, fitScale * 2), { x: event.clientX, y: event.clientY })
  }

  /** Bigger than the panel: dragging pans. */
  const overflowing =
    !!natural && (natural.width * scale + PADDING * 2 > viewSize.width || natural.height * scale + PADDING * 2 > viewSize.height)

  return (
    <div className="flex min-h-0 flex-1 flex-col">
      <div
        ref={viewportRef}
        tabIndex={0}
        onKeyDown={onKeyDown}
        onPointerDown={onPointerDown}
        onPointerMove={onPointerMove}
        onPointerUp={onPointerUp}
        onPointerCancel={() => (drag.current = null)}
        className={`min-h-0 flex-1 overflow-auto outline-none ${overflowing ? 'cursor-grab active:cursor-grabbing' : ''}`}
        // Checkerboard so transparent images stay visible in both themes.
        style={{
          backgroundImage:
            'linear-gradient(45deg, var(--muted) 25%, transparent 25%), linear-gradient(-45deg, var(--muted) 25%, transparent 25%), linear-gradient(45deg, transparent 75%, var(--muted) 75%), linear-gradient(-45deg, transparent 75%, var(--muted) 75%)',
          backgroundSize: '16px 16px',
          backgroundPosition: '0 0, 0 8px, 8px -8px, -8px 0',
        }}
      >
        <div className="flex min-h-full min-w-full w-max items-center justify-center" style={{ padding: PADDING }}>
          <img
            ref={imageRef}
            src={url}
            alt={alt}
            draggable={false}
            onLoad={(event) =>
              setNatural({ width: event.currentTarget.naturalWidth, height: event.currentTarget.naturalHeight })
            }
            onError={() => setFailed(true)}
            className={`max-w-none select-none ${overflowing ? '' : zoom !== null && zoom > fitScale ? 'cursor-zoom-out' : 'cursor-zoom-in'}`}
            style={
              natural
                ? {
                    width: natural.width * scale,
                    height: natural.height * scale,
                    // Crisp pixels when blown up, like any image viewer.
                    imageRendering: scale >= 3 ? 'pixelated' : 'auto',
                  }
                : { visibility: 'hidden' }
            }
          />
        </div>
      </div>

      <div className="flex h-10 shrink-0 items-center gap-1 border-t border-border px-2 text-[12.5px] text-fg-subtle">
        {natural && (
          <span className="px-1 tabular-nums">
            {natural.width} × {natural.height} px
          </span>
        )}
        <span className="flex-1" />
        <ToolButton label="Zoom out" onClick={() => zoomTo(scale / STEP)} disabled={scale <= MIN_SCALE}>
          <IconMinus className="size-3.5" />
        </ToolButton>
        <span className="w-12 text-center tabular-nums" aria-live="polite">
          {Math.round(scale * 100)}%
        </span>
        <ToolButton label="Zoom in" onClick={() => zoomTo(scale * STEP)} disabled={scale >= MAX_SCALE}>
          <IconAdd className="size-3.5" />
        </ToolButton>
        <ToolButton label="Fit to panel (0)" onClick={() => zoomTo(null)} active={zoom === null}>
          Fit
        </ToolButton>
        <ToolButton label="Actual size (1)" onClick={() => zoomTo(1)} active={zoom !== null && Math.abs(zoom - 1) < 0.001}>
          1:1
        </ToolButton>
      </div>
    </div>
  )
}

function ToolButton({
  label,
  onClick,
  disabled,
  active,
  children,
}: {
  label: string
  onClick: () => void
  disabled?: boolean
  active?: boolean
  children: React.ReactNode
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      disabled={disabled}
      title={label}
      aria-label={label}
      aria-pressed={active}
      className="btn btn-ghost btn-xs min-w-7 px-2!"
    >
      {children}
    </button>
  )
}
