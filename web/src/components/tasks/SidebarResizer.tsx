import { useRef } from 'react'
import { clampSidebar, SIDEBAR_DEFAULT, SIDEBAR_MIN, SIDEBAR_WIDTH_KEY } from '@/lib/sidebarWidth'

/**
 * The sidebar's left edge: drag it to resize (the width is remembered), or
 * focus it and use the arrow keys. Wide screens only; below that the sidebar
 * covers the page.
 */
export default function SidebarResizer({
  width,
  onResize,
  onDragChange,
}: {
  width: number
  onResize: (width: number) => void
  /** True while its width changes here: the sidebar shouldn't animate it then. */
  onDragChange?: (dragging: boolean) => void
}) {
  const settling = useRef(0)
  const start = () => {
    cancelAnimationFrame(settling.current)
    onDragChange?.(true)
  }
  // Two frames on, once the new width is painted: any sooner and the last step would animate.
  const settle = () => {
    settling.current = requestAnimationFrame(() => {
      settling.current = requestAnimationFrame(() => onDragChange?.(false))
    })
  }
  const save = (value: number) => {
    try {
      localStorage.setItem(SIDEBAR_WIDTH_KEY, String(value))
    } catch {
      // Storage blocked: the width just doesn't persist.
    }
  }
  /** Straight to a width, for the keys and the double-click. */
  const jump = (value: number) => {
    start()
    onResize(value)
    save(value)
    settle()
  }
  return (
    <div
      role="separator"
      aria-orientation="vertical"
      aria-label="Resize sidebar"
      aria-valuenow={width}
      aria-valuemin={SIDEBAR_MIN}
      tabIndex={0}
      className="group absolute inset-y-0 -left-1 z-10 hidden w-2 cursor-col-resize touch-none outline-none lg:block"
      onPointerDown={(event) => {
        event.preventDefault()
        const handle = event.currentTarget
        // Captured, so the drag keeps going over the editor, browser or desktop frames.
        handle.setPointerCapture(event.pointerId)
        const right = handle.parentElement!.getBoundingClientRect().right
        // While dragging, the width goes straight onto the element that sets
        // --sidebar-width, once a frame, with no React render: the page
        // re-rendering on every move is what made dragging lag. React gets the
        // final width on release.
        const sized = handle.closest<HTMLElement>('[data-sidebar-width]')
        let latest = width
        let frame = 0
        start()
        const move = (e: PointerEvent) => {
          latest = clampSidebar(right - e.clientX)
          if (!sized) return onResize(latest)
          if (!frame) {
            frame = requestAnimationFrame(() => {
              frame = 0
              sized.style.setProperty('--sidebar-width', `${latest}px`)
            })
          }
        }
        const up = () => {
          handle.removeEventListener('pointermove', move)
          handle.removeEventListener('pointerup', up)
          handle.removeEventListener('pointercancel', up)
          cancelAnimationFrame(frame)
          sized?.style.setProperty('--sidebar-width', `${latest}px`)
          document.body.style.removeProperty('cursor')
          document.body.style.removeProperty('user-select')
          onResize(latest)
          settle()
          save(latest)
        }
        document.body.style.cursor = 'col-resize'
        document.body.style.userSelect = 'none'
        handle.addEventListener('pointermove', move)
        handle.addEventListener('pointerup', up)
        handle.addEventListener('pointercancel', up)
      }}
      onDoubleClick={() => jump(SIDEBAR_DEFAULT)}
      onKeyDown={(event) => {
        if (event.key !== 'ArrowLeft' && event.key !== 'ArrowRight') return
        event.preventDefault()
        jump(clampSidebar(width + (event.key === 'ArrowLeft' ? 24 : -24)))
      }}
    >
      {/* A line that shows on hover, while dragging and on keyboard focus. */}
      <span className="absolute inset-y-0 left-1/2 w-px -translate-x-1/2 bg-transparent group-hover:bg-border-strong group-focus-visible:bg-border-focus group-active:bg-border-focus" />
    </div>
  )
}
