import { AnimatePresence, motion } from 'framer-motion'
import type { ReactNode } from 'react'
import { cx } from './cx'

/** Label above, the control, then a hint or an error that slides in. */
export default function Field({
  label,
  htmlFor,
  hint,
  error,
  optional = false,
  className,
  children,
}: {
  label: ReactNode
  htmlFor?: string
  hint?: ReactNode
  error?: ReactNode
  optional?: boolean
  className?: string
  children: ReactNode
}) {
  return (
    <div className={cx('flex flex-col gap-[7px]', className)}>
      <label htmlFor={htmlFor} className="flex items-baseline gap-1.5 px-0.5 text-[13px] leading-5 font-medium">
        {label}
        {optional && <span className="text-[12px] font-normal text-fg-subtle">(optional)</span>}
      </label>
      {children}
      <AnimatePresence initial={false} mode="popLayout">
        {error ? (
          <motion.p
            key="error"
            role="alert"
            initial={{ opacity: 0, y: -3 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.18, ease: [0.22, 1, 0.36, 1] }}
            className="px-0.5 text-[12.5px] leading-[17px] text-danger"
          >
            {error}
          </motion.p>
        ) : hint ? (
          <p key="hint" className="px-0.5 text-[12.5px] leading-[17px] text-fg-subtle">
            {hint}
          </p>
        ) : null}
      </AnimatePresence>
    </div>
  )
}
