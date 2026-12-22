import { router } from 'expo-router'

/*
 * Long text on a screen of its own (scripts, a whole .env file, something to
 * paste on the desktop): app/text.tsx. What it's for stays here while it's open,
 * as text can be too long, and too private, for a link's parameters.
 */
export interface TextRequest {
  title: string
  /** What goes in it, over the field. */
  line?: string
  value: string
  placeholder?: string
  mono?: boolean
  /** The button's name. */
  action?: string
  /** Reads what's typed so far: "12 variables". */
  count?: (text: string) => string
  onDone: (text: string) => void
}

let request: TextRequest | null = null
export const openText = (next: TextRequest) => {
  request = next
  router.push('/text')
}
export const textRequest = () => request
