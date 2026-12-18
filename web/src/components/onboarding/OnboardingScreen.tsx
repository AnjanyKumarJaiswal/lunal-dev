import { AnimatePresence, motion, useReducedMotion } from 'framer-motion'
import { useEffect, useId, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import type { IconType } from 'react-icons'
import { FaGithub, FaReddit, FaStar, FaYoutube } from 'react-icons/fa'
import { FaXTwitter } from 'react-icons/fa6'
import { FcGoogle } from 'react-icons/fc'
import { LuEllipsis, LuSparkles, LuUsers } from 'react-icons/lu'
import { SiYcombinator } from 'react-icons/si'
import { useQuery } from '@tanstack/react-query'
import { useLocation } from 'react-router-dom'
import GithubConnect from '@/components/onboarding/GithubConnect'
import ConnectorSelect from '@/components/onboarding/ConnectorSelect'
import { Loading } from '@/components/ui/Spinner'
import { cx } from '@/components/ui/cx'
import { IconCheck, IconClose } from '@/icons'
import Button, { IconButton } from '@/components/ui/Button'
import { useGithubStatus } from '@/hooks/useGithub'
import { useSaveOnboarding, type MeUser } from '@/hooks/useMe'
import { useAgentCatalog, useCredentials, useProviderCatalog } from '@/hooks/useProviders'
import { ONBOARDING_STEPS as STEPS, useOnboardingSteps, type OnboardingStep as StepId } from '@/hooks/useOnboarding'
import { apiErrorMessage } from '@/lib/apiError'
import { toast } from '@/lib/toast'

const EASE = [0.22, 1, 0.36, 1] as const

const REPO = 'rinkitadhana/lunal'
const REPO_URL = `https://github.com/${REPO}`

const SOURCES = [
  'X (Twitter)',
  'YouTube',
  'Reddit',
  'Hacker News',
  'Google search',
  'An AI assistant',
  'A friend or colleague',
] as const
const OTHER = 'Other'

/** Each choice's mark, in its brand's color where it has one. */
const SOURCE_ICONS: Record<string, { Icon: IconType; className?: string }> = {
  'X (Twitter)': { Icon: FaXTwitter },
  YouTube: { Icon: FaYoutube, className: 'text-[#ff0033]' },
  Reddit: { Icon: FaReddit, className: 'text-[#ff4500]' },
  'Hacker News': { Icon: SiYcombinator, className: 'text-[#ff6600]' },
  'Google search': { Icon: FcGoogle },
  'An AI assistant': { Icon: LuSparkles, className: 'text-fg-muted' },
  'A friend or colleague': { Icon: LuUsers, className: 'text-fg-muted' },
  [OTHER]: { Icon: LuEllipsis, className: 'text-fg-muted' },
}

const COPY: Record<StepId, { title: string; subtitle: string }> = {
  heard: { title: 'Where did you hear about Lunal?', subtitle: 'It helps us know what’s working.' },
  github: { title: 'Connect GitHub', subtitle: 'Agents clone your repos and open pull requests. You choose which repos.' },
  agent: { title: 'Add a coding agent', subtitle: 'Your own subscription or API key: Claude Code, Codex and more.' },
  sandbox: { title: 'Choose a sandbox provider', subtitle: 'The machines your agents run in. They bill to your own account.' },
  star: { title: 'One last thing', subtitle: 'If Lunal looks useful, a star on GitHub helps more people find it.' },
}

/**
 * New accounts go through this before anything else, as a page in the app:
 * where they heard of us, GitHub, a coding agent, a sandbox provider, then a
 * star on the repo. It reopens where it was left (GitHub sends you away and
 * back) until it's finished.
 */
export default function OnboardingScreen({
  me,
  onFinished,
  onClose,
}: {
  me: MeUser
  /** After the last step. */
  onFinished: () => void
  /** The × or a click outside the card. */
  onClose: () => void
}) {
  const location = useLocation()
  const credentials = useCredentials()
  const github = useGithubStatus()
  const agents = useAgentCatalog()
  const providers = useProviderCatalog()
  const save = useSaveOnboarding()

  const steps = useOnboardingSteps(me)
  const loading = steps.loading || agents.isLoading || providers.isLoading
  const done = steps.done

  // Opens on the first step not done yet; from then on, Back and Continue move it.
  const [step, setStep] = useState<StepId | null>(null)
  const current = step ?? (loading ? null : steps.next)
  const index = current ? STEPS.indexOf(current) : 0

  // Where you heard of us: a choice, or your own words for Other.
  const saved = me.heardFrom ?? ''
  const savedIsChoice = (SOURCES as readonly string[]).includes(saved)
  const [choice, setChoice] = useState<string>(saved ? (savedIsChoice ? saved : OTHER) : '')
  const [other, setOther] = useState(saved && !savedIsChoice ? saved : '')
  const heardFrom = choice === OTHER ? other.trim() : choice

  const go = (to: StepId) => setStep(to)

  const next = async () => {
    if (!current) return
    try {
      if (current === 'heard') {
        if (heardFrom !== me.heardFrom) await save.mutateAsync({ heardFrom })
      } else if (current === 'star') {
        await save.mutateAsync({ complete: true })
        onFinished()
        return
      }
      go(STEPS[index + 1]!)
    } catch (error) {
      toast.error("Couldn't save that", { description: apiErrorMessage(error) })
    }
  }

  const canContinue = current === 'heard' ? !!heardFrom : current ? done[current] || current === 'star' : false
  const copy = current ? COPY[current] : null

  // A press outside the card closes it. A native listener on the backdrop itself, so presses in
  // dialogs and menus the steps open (portaled to the body) never count as outside.
  const titleId = useId()
  const reduceMotion = useReducedMotion()
  const backdropRef = useRef<HTMLDivElement>(null)
  const cardRef = useRef<HTMLDivElement>(null)
  const closeRef = useRef(onClose)
  closeRef.current = onClose
  useEffect(() => {
    const backdrop = backdropRef.current
    if (!backdrop) return
    const onPointerDown = (event: PointerEvent) => {
      if (!cardRef.current?.contains(event.target as Node)) closeRef.current()
    }
    // Escape closes it too, unless a dialog a step opened is on top (that one closes first).
    const onKey = (event: KeyboardEvent) => {
      if (event.key !== 'Escape' || document.querySelectorAll('[aria-modal="true"]').length > 1) return
      closeRef.current()
    }
    cardRef.current?.focus()
    backdrop.addEventListener('pointerdown', onPointerDown)
    window.addEventListener('keydown', onKey)
    return () => {
      backdrop.removeEventListener('pointerdown', onPointerDown)
      window.removeEventListener('keydown', onKey)
    }
  }, [])

  // Like the app's dialogs: over the whole page on the light scrim, centered, under any dialog a step opens.
  return createPortal(
    <motion.div
      ref={backdropRef}
      className="fixed inset-0 z-40 overflow-y-auto bg-[var(--scrim)]"
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      transition={{ duration: 0.2, ease: 'easeOut' }}
    >
      <div className="flex min-h-full items-center justify-center p-4">
        <motion.div
          ref={cardRef}
          tabIndex={-1}
          role="dialog"
          aria-modal="true"
          aria-labelledby={titleId}
          // Like the task box: the white card in a dark tray, everything on the card.
          className="w-full max-w-[560px] rounded-[16px] bg-tray p-1 shadow-popover outline-none"
          initial={reduceMotion ? { opacity: 0 } : { opacity: 0, y: 8, scale: 0.97 }}
          animate={{ opacity: 1, y: 0, scale: 1 }}
          transition={{ duration: 0.26, ease: EASE }}
        >
          <div className="flex flex-col rounded-2xl bg-surface shadow-card">
          {/* Progress: one segment per step, the count, then the ×. */}
          <div className="flex items-center gap-3 pt-3 pr-3 pl-5">
            <div className="flex flex-1 gap-1" aria-hidden>
              {STEPS.map((id, i) => (
                <span key={id} className="h-1 flex-1 overflow-hidden rounded-full bg-wash-strong">
                  <motion.span
                    className="block h-full rounded-full bg-foreground"
                    initial={false}
                    animate={{ width: i < index || (i === index && current && done[current]) ? '100%' : '0%' }}
                    transition={{ duration: 0.26, ease: EASE }}
                  />
                </span>
              ))}
            </div>
            <span className="shrink-0 text-[12px] leading-4 text-fg-subtle tabular-nums">
              {index + 1} of {STEPS.length}
            </span>
            <IconButton label="Close" size="sm" onClick={onClose} className="shrink-0">
              <IconClose />
            </IconButton>
          </div>

          {/* One height for every step, so the card never changes size; a longer step scrolls inside it. */}
          <div className="h-[min(300px,calc(100dvh-200px))] overflow-y-auto">
            {!current || !copy ? (
              <Loading className="h-full" />
            ) : (
              <AnimatePresence mode="wait" initial={false}>
                <motion.div
                  key={current}
                  // Blur-in swap between steps.
                  initial={reduceMotion ? { opacity: 0 } : { opacity: 0, y: 6, filter: 'blur(3px)' }}
                  animate={{ opacity: 1, y: 0, filter: 'blur(0px)' }}
                  exit={reduceMotion ? { opacity: 0 } : { opacity: 0, y: -4, filter: 'blur(3px)' }}
                  transition={{ duration: 0.2, ease: EASE }}
                  className="px-5 pt-3 pb-5"
                >
                  <h2 id={titleId} className="text-base leading-[22px] font-semibold tracking-[-0.01em]">
                    {copy.title}
                  </h2>
                  <p className="mt-0.5 text-[13px] leading-5 text-fg-muted">{copy.subtitle}</p>

                  <div className="mt-4">
                    {current === 'heard' && (
                      <HeardFrom choice={choice} onChoice={setChoice} other={other} onOther={setOther} onSubmit={() => void next()} />
                    )}
                    {current === 'github' && <GithubConnect status={github.data} returnTo={location.pathname + location.search} />}
                    {current === 'agent' && (
                      <ConnectorSelect kind="AGENT" catalog={agents.data ?? []} credentials={credentials.data ?? []} />
                    )}
                    {current === 'sandbox' && (
                      <ConnectorSelect kind="SANDBOX" catalog={providers.data ?? []} credentials={credentials.data ?? []} />
                    )}
                    {current === 'star' && <StarRepo />}
                  </div>
                </motion.div>
              </AnimatePresence>
            )}
          </div>

          <footer className="flex shrink-0 items-center justify-between gap-2 border-t border-border px-5 py-3">
            {index > 0 ? (
              <Button variant="secondary" size="sm" onClick={() => go(STEPS[index - 1]!)}>
                Back
              </Button>
            ) : (
              <span />
            )}
            <Button variant="primary" size="sm" onClick={() => void next()} disabled={!canContinue || save.isPending}>
              {current === 'star' ? 'Start using Lunal' : 'Continue'}
            </Button>
          </footer>
          </div>
        </motion.div>
      </div>
    </motion.div>,
    document.body,
  )
}

function HeardFrom({
  choice,
  onChoice,
  other,
  onOther,
  onSubmit,
}: {
  choice: string
  onChoice: (value: string) => void
  other: string
  onOther: (value: string) => void
  onSubmit: () => void
}) {
  return (
    <div>
      <div role="radiogroup" aria-label="Where did you hear about Lunal?" className="grid gap-2 sm:grid-cols-2">
        {[...SOURCES, OTHER].map((source) => {
          const active = source === choice
          const { Icon, className } = SOURCE_ICONS[source]!
          return (
            <button
              key={source}
              type="button"
              role="radio"
              aria-checked={active}
              onClick={() => onChoice(source)}
              className={cx(
                'flex h-10 items-center gap-2.5 rounded-[9px] px-3.5 text-left text-[13.5px] transition-[box-shadow,background-color] duration-150',
                // The chosen one's ring is its focus mark too: no second ring around it.
                active ? 'bg-wash shadow-[0_0_0_1.5px_var(--brand)] focus-visible:outline-none' : 'bg-surface shadow-card hover:shadow-card-hover',
              )}
            >
              <Icon className={cx('size-4 shrink-0', className)} aria-hidden />
              <span className="flex-1">{source}</span>
              {active && <IconCheck className="size-4" />}
            </button>
          )
        })}
      </div>
      <AnimatePresence initial={false}>
        {choice === OTHER && (
          <motion.div
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: 'auto', opacity: 1 }}
            exit={{ height: 0, opacity: 0 }}
            transition={{ duration: 0.28, ease: [0.22, 1, 0.36, 1] }}
            // Room around the field so its focus ring isn't clipped while it opens.
            className="-mx-1 -mb-1 overflow-hidden"
          >
            <div className="px-1 pt-3 pb-1">
              <input
                autoFocus
                value={other}
                onChange={(event) => onOther(event.target.value)}
                onKeyDown={(event) => event.key === 'Enter' && other.trim() && onSubmit()}
                maxLength={200}
                placeholder="Tell us where"
                className="field"
              />
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  )
}

/** The last step: Lunal's mark with a star on it, the repo, and a Star on GitHub button with the star count. */
/** The repo's star count, from GitHub's public API. Null until it loads, or if it can't. */
const useStarCount = () =>
  useQuery({
    queryKey: ['lunal-repo-stars'],
    queryFn: async () => {
      const response = await fetch(`https://api.github.com/repos/${REPO}`, { headers: { accept: 'application/vnd.github+json' } })
      if (!response.ok) return null
      const repo = (await response.json()) as { stargazers_count?: number }
      return typeof repo.stargazers_count === 'number' ? repo.stargazers_count : null
    },
    staleTime: 10 * 60_000,
    retry: false,
  })

const compact = new Intl.NumberFormat(undefined, { notation: 'compact', maximumFractionDigits: 1 })

function StarRepo() {
  const stars = useStarCount()
  const [starred, setStarred] = useState(false)
  return (
    <div className="flex flex-col items-center pt-1 text-center">
      <span className="relative grid size-14 place-items-center rounded-2xl bg-surface shadow-card">
        <img src="/logo-80.webp" srcSet="/logo-80.webp 2x, /logo-120.webp 3x" alt="" width={32} height={32} className="size-8 rounded-md" />
        <span className="absolute -right-1.5 -bottom-1.5 grid size-6 place-items-center rounded-full bg-surface shadow-card">
          <FaStar className="size-3.5 text-[#e3b341]" />
        </span>
      </span>
      <p className="mt-3 text-[14px] font-medium">{REPO}</p>
      <p className="mt-0.5 text-[12.5px] text-fg-muted">Free and open source. Run your coding agents in the cloud.</p>

      <a
        href={REPO_URL}
        target="_blank"
        rel="noreferrer"
        onClick={() => setStarred(true)}
        className="mt-5 inline-flex h-9 items-stretch overflow-hidden rounded-[9px] bg-brand text-[13px] font-medium text-on-brand shadow-card transition-[filter] hover:brightness-105"
      >
        <span className="flex items-center gap-2 px-4">
          <FaGithub className="size-4 text-[#111]" />
          {starred ? 'Thanks for the star!' : 'Star on GitHub'}
        </span>
        {/* The count, split off like GitHub's own button; hidden if GitHub doesn't answer. */}
        {stars.data != null && (
          <span className="flex items-center gap-1.5 border-l border-black/15 bg-black/5 px-3 text-[#111] tabular-nums">
            <FaStar className={cx('size-3', starred ? 'text-[#b8860b]' : 'text-[#111]')} />
            {compact.format(stars.data)}
          </span>
        )}
      </a>
    </div>
  )
}
