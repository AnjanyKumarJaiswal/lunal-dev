import { useEffect, useState } from 'react'
import { AppState } from 'react-native'

const LINES = {
  // Midnight to 5
  late: [
    'Late night coding?',
    'Pulling an all-nighter again?',
    'Still up? Let’s ship it.',
    'One more fix, then sleep?',
    'The bugs don’t sleep either.',
    'Go to bed. Your agent’s got this.',
  ],
  // 5 to 9
  early: ['Up before the bugs?', 'Early start today?', 'Coffee first, then code?', 'Up early, or still up?'],
  // 9 to noon
  morning: ['Good morning. What are we building?', 'Fresh day, fresh branch.', 'What’s first today?', 'Morning. Got a bug to squash?'],
  // Noon to 5
  afternoon: ['Good afternoon. What’s next?', 'Post-lunch bug hunt?', 'What should we ship today?', 'Beating the afternoon slump?'],
  // 5 to 9
  evening: ['Good evening. One more feature?', 'Wrapping up, or just starting?', 'Evening. What’s left to ship?', 'Side project time?'],
  // 9 to midnight
  night: ['Night shift begins?', 'Just one more commit?', 'Quiet hours, good code.', 'Winding down, or warming up?'],
  // Saturday and Sunday, 9 to 5
  weekend: [
    'Weekend project time?',
    'Coding on a weekend? Respect.',
    'No meetings today. Let’s build.',
    'What are we building this weekend?',
  ],
}
type Slot = keyof typeof LINES

const slotAt = (now: Date): Slot => {
  const hour = now.getHours()
  if (hour < 5) return 'late'
  if (hour < 9) return 'early'
  if (hour >= 21) return 'night'
  if (hour >= 17) return 'evening'
  if (now.getDay() % 6 === 0) return 'weekend'
  return hour < 12 ? 'morning' : 'afternoon'
}

const pick = (slot: Slot) => ({ slot, line: LINES[slot][Math.floor(Math.random() * LINES[slot].length)]! })

/** A line for the time of day on this phone. It stays put until that part of the day is over. */
export function useGreeting() {
  const [greeting, setGreeting] = useState(() => pick(slotAt(new Date())))
  useEffect(() => {
    const check = () =>
      setGreeting((current) => {
        const slot = slotAt(new Date())
        return slot === current.slot ? current : pick(slot)
      })
    const timer = setInterval(check, 60_000)
    const watch = AppState.addEventListener('change', (state) => state === 'active' && check())
    return () => {
      clearInterval(timer)
      watch.remove()
    }
  }, [])
  return greeting.line
}
