import { AnimatePresence, motion, useReducedMotion } from 'framer-motion'
import { useEffect, useRef, useState, useSyncExternalStore } from 'react'
import { createPortal } from 'react-dom'
import { IconCheckCircle, IconError, IconInfo } from '@/icons'
import { getToasts, subscribeToasts, toast, type ToastItem } from '@/lib/toast'

const VARIANTS = {
  success: { Icon: IconCheckCircle, iconClass: 'text-success', role: 'status' },
  error: { Icon: IconError, iconClass: 'text-danger', role: 'alert' },
  info: { Icon: IconInfo, iconClass: 'text-info', role: 'status' },
} as const

/** Auto-dismiss timer that pauses while the toast is hovered. */
function useDismissTimer(item: ToastItem, paused: boolean) {
  const remaining = useRef(item.duration)

  // A refreshed (re-fired) toast gets its full duration back.
  useEffect(() => {
    remaining.current = item.duration
  }, [item.version, item.duration])

  useEffect(() => {
    if (paused || remaining.current === Infinity) return
    const startedAt = Date.now()
    const timer = window.setTimeout(() => toast.dismiss(item.id), remaining.current)
    return () => {
      window.clearTimeout(timer)
      remaining.current -= Date.now() - startedAt
    }
  }, [paused, item.id, item.version])
}

/** One small card: icon and text. Click it to dismiss. */
function ToastCard({ item }: { item: ToastItem }) {
  const [hovered, setHovered] = useState(false)
  const reduceMotion = useReducedMotion()
  useDismissTimer(item, hovered)
  const { Icon, iconClass, role } = VARIANTS[item.variant]

  return (
    <motion.li
      layout={!reduceMotion}
      initial={{ opacity: 0, y: reduceMotion ? 0 : 8 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, transition: { duration: 0.15 } }}
      transition={{ duration: 0.2, ease: [0.22, 1, 0.36, 1] }}
      role={role}
      aria-live={role === 'alert' ? 'assertive' : 'polite'}
      onMouseEnter={() => setHovered(true)}
      onMouseLeave={() => setHovered(false)}
      onClick={() => toast.dismiss(item.id)}
      title="Dismiss"
      className="pointer-events-auto flex cursor-default items-start gap-2.5 rounded-xl bg-surface px-3.5 py-2.5 shadow-popover"
    >
      <Icon className={`mt-0.5 size-4 shrink-0 ${iconClass}`} aria-hidden />
      <div className="min-w-0">
        <p className="text-[13px] leading-5 font-medium text-foreground">{item.message}</p>
        {item.description && (
          <p className="text-[12.5px] leading-[18px] [overflow-wrap:anywhere] text-fg-muted">{item.description}</p>
        )}
      </div>
    </motion.li>
  )
}

export default function ToastHost() {
  const items = useSyncExternalStore(subscribeToasts, getToasts, getToasts)

  return createPortal(
    <ol
      aria-label="Notifications"
      className="pointer-events-none fixed right-4 bottom-4 z-[9999] flex w-[min(340px,calc(100vw-2rem))] flex-col items-end gap-2"
    >
      <AnimatePresence initial={false}>
        {items.map((item) => (
          <ToastCard key={item.id} item={item} />
        ))}
      </AnimatePresence>
    </ol>,
    document.body,
  )
}
