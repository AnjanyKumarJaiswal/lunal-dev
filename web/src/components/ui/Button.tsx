import { forwardRef, type ButtonHTMLAttributes, type ReactNode } from 'react'
import { buttonClass, type ButtonSize, type ButtonVariant } from './classes'
import Spinner from './Spinner'

type Props = ButtonHTMLAttributes<HTMLButtonElement> & {
  variant?: ButtonVariant
  size?: ButtonSize
  /** Leading icon; turns into a spinner while loading. */
  icon?: ReactNode
  /** Trailing icon. */
  iconEnd?: ReactNode
  /** Blocks clicks, spins the icon and shimmers the label. */
  loading?: boolean
  round?: boolean
}

const Button = forwardRef<HTMLButtonElement, Props>(function Button(
  { variant = 'secondary', size = 'md', icon, iconEnd, loading = false, round, className, children, onClick, type = 'button', ...rest },
  ref,
) {
  const label = typeof children === 'string' ? children : undefined
  return (
    <button
      ref={ref}
      type={type}
      aria-busy={loading || undefined}
      onClick={loading ? (event) => event.preventDefault() : onClick}
      className={buttonClass({ variant, size, round, className })}
      {...rest}
    >
      {loading ? <Spinner /> : icon}
      {children !== undefined &&
        (label ? (
          <span className="shimmer" data-active={loading || undefined} data-text={label}>
            {label}
          </span>
        ) : (
          children
        ))}
      {!loading && iconEnd}
    </button>
  )
})
export default Button

type IconButtonProps = ButtonHTMLAttributes<HTMLButtonElement> & {
  /** Also the tooltip. */
  label: string
  variant?: ButtonVariant
  size?: ButtonSize
  loading?: boolean
  pressed?: boolean
  /** Its keyboard shortcut, shown in the tooltip ("⌘B"). */
  shortcut?: string
  children: ReactNode
}

/** A square button holding just an icon. */
export const IconButton = forwardRef<HTMLButtonElement, IconButtonProps>(function IconButton(
  { label, variant = 'ghost', size = 'sm', loading = false, pressed, shortcut, className, children, type = 'button', ...rest },
  ref,
) {
  return (
    <button
      ref={ref}
      type={type}
      aria-label={label}
      title={shortcut ? `${label} (${shortcut})` : label}
      aria-pressed={pressed}
      aria-busy={loading || undefined}
      className={buttonClass({ variant, size, iconOnly: true, className })}
      {...rest}
    >
      {loading ? <Spinner /> : children}
    </button>
  )
})
