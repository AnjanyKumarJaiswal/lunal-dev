import { useState } from 'react'
import { IconCheck, IconCopy } from '@/icons'
import { toast } from '@/lib/toast'
import { IconButton } from './Button'
import type { ButtonSize, ButtonVariant } from './classes'

/** Copies text; its icon turns into a check for a moment. */
export default function CopyButton({
  text,
  label = 'Copy',
  size = 'xs',
  variant = 'ghost',
  className,
}: {
  text: string | (() => string)
  label?: string
  size?: ButtonSize
  variant?: ButtonVariant
  className?: string
}) {
  const [copied, setCopied] = useState(false)

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(typeof text === 'function' ? text() : text)
      setCopied(true)
      setTimeout(() => setCopied(false), 1500)
    } catch {
      toast.error("Couldn't copy. Select the text and copy it manually.")
    }
  }

  return (
    <IconButton label={copied ? 'Copied' : label} size={size} variant={variant} onClick={copy} className={className}>
      <span key={String(copied)} className="flex animate-blur-in [&>svg]:size-3.5">
        {copied ? <IconCheck className="text-success" /> : <IconCopy />}
      </span>
    </IconButton>
  )
}
