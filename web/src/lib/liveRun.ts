import { useEffect, useSyncExternalStore } from 'react'
import { foldRun, type AgentEvent, type RunState } from '@lunal/shared'
import { getAuthToken } from '@/lib/authToken'
import { playAskSound, playDoneSound } from '@/lib/sounds'

/*
 * A chat's run as it happens. Core streams it as server-sent events: the run
 * so far, then each agent event. Events can come by the hundred a second
 * while the agent writes, so they queue up and are folded in once per frame:
 * React hears about one change per frame, not one per token.
 */

export interface LiveRun {
  /** The reply message the run fills in. */
  messageId: string
  run: RunState
}

const BASE = import.meta.env.VITE_API_URL || '/api'
const RETRY_MS = [500, 1000, 2000, 4000, 8000]

class ChatStream {
  value: LiveRun | null = null
  private listeners = new Set<() => void>()
  private queue: AgentEvent[] = []
  /** The pending fold: a frame, or a timer in a hidden tab. */
  private pending: (() => void) | null = null
  private abort: AbortController | null = null
  private users = 0
  private retries = 0
  private ended = false
  /** Requests already seen, so each one sounds once. */
  private asked = new Set<string>()
  onEnd: (() => void) | null = null

  private readonly url: string

  constructor(url: string) {
    this.url = url
  }

  subscribe = (listener: () => void) => {
    this.listeners.add(listener)
    return () => this.listeners.delete(listener)
  }

  get = () => this.value

  /** Someone wants the stream: opens it if it isn't. */
  open() {
    this.users++
    if (this.users === 1) {
      this.ended = false
      this.retries = 0
      void this.connect()
    }
    return () => {
      this.users--
      if (this.users > 0) return
      this.abort?.abort()
      this.abort = null
      this.pending?.()
      this.pending = null
      this.queue = []
      this.set(null)
    }
  }

  private set(value: LiveRun | null) {
    this.value = value
    for (const listener of this.listeners) listener()
  }

  private flush = () => {
    this.pending = null
    if (!this.value || !this.queue.length) return (this.queue = [])
    let run = this.value.run
    for (const event of this.queue) run = foldRun(run, event)
    this.queue = []
    this.set({ ...this.value, run })
    if (this.noteAsked(run)) playAskSound()
  }

  /** Marks the run's waiting requests seen; true if any was new. */
  private noteAsked(run: RunState) {
    let fresh = false
    for (const request of run.waiting) {
      if (this.asked.has(request.id)) continue
      this.asked.add(request.id)
      fresh = true
    }
    return fresh
  }

  private async connect() {
    const abort = new AbortController()
    this.abort = abort
    try {
      const token = await getAuthToken()
      const response = await fetch(`${BASE}${this.url}`, {
        signal: abort.signal,
        headers: { accept: 'text/event-stream', ...(token ? { authorization: `Bearer ${token}` } : {}) },
      })
      if (!response.ok || !response.body) throw new Error(`stream ${response.status}`)
      const reader = response.body.getReader()
      const decoder = new TextDecoder()
      let buffer = ''
      for (;;) {
        const { value, done } = await reader.read()
        if (done) break
        buffer += decoder.decode(value, { stream: true })
        let end: number
        while ((end = buffer.indexOf('\n\n')) !== -1) {
          this.handle(buffer.slice(0, end))
          buffer = buffer.slice(end + 2)
        }
      }
    } catch {
      // Dropped or refused: retried below.
    }
    if (abort.signal.aborted || this.ended || this.users === 0) return
    // Dropped mid-run: reconnect; the server starts over with the run so far.
    setTimeout(() => {
      if (!abort.signal.aborted && this.users > 0 && !this.ended) void this.connect()
    }, RETRY_MS[Math.min(this.retries++, RETRY_MS.length - 1)])
  }

  private handle(frame: string) {
    let event = 'message'
    let data = ''
    for (const line of frame.split('\n')) {
      if (line.startsWith('event:')) event = line.slice(6).trim()
      else if (line.startsWith('data:')) data += line.slice(5).trim()
    }
    if (event === 'run') {
      this.retries = 0
      this.queue = []
      const live = JSON.parse(data) as LiveRun
      // The run so far: what it already asks was heard before (or on another page).
      this.noteAsked(live.run)
      this.set(live)
    } else if (event === 'event') {
      const agentEvent = JSON.parse(data) as AgentEvent
      this.queue.push(agentEvent)
      // A question rings the moment it arrives, not when it's folded in: a hidden tab's
      // timers can be held back for seconds (or a minute), and that's when you need the sound.
      if (agentEvent.type === 'request.open' && !this.asked.has(agentEvent.request.id)) {
        this.asked.add(agentEvent.request.id)
        playAskSound()
      }
      if (this.pending) return
      // Hidden tabs get no frames: fold there on a timer instead.
      if (document.hidden) {
        const timer = setTimeout(this.flush, 250)
        this.pending = () => clearTimeout(timer)
      } else {
        const frame = requestAnimationFrame(this.flush)
        this.pending = () => cancelAnimationFrame(frame)
      }
    } else if (event === 'end') {
      this.ended = true
      this.pending?.()
      this.flush()
      playDoneSound()
      this.onEnd?.()
    }
  }
}

const streams = new Map<string, ChatStream>()

const streamFor = (taskId: string, chatId: string) => {
  const key = `${taskId}/${chatId}`
  let stream = streams.get(key)
  if (!stream) streams.set(key, (stream = new ChatStream(`/tasks/${taskId}/chats/${chatId}/live`)))
  return stream
}

const NONE = () => () => {}
const NOTHING = () => null

/**
 * The chat's run while `active` (the chat is running), live. `onEnd` is told
 * when it finishes, to fetch the saved result.
 */
export const useLiveRun = (taskId: string, chatId: string | undefined, active: boolean, onEnd: () => void): LiveRun | null => {
  const stream = chatId && active ? streamFor(taskId, chatId) : null
  useEffect(() => {
    if (!stream) return
    stream.onEnd = onEnd
    return stream.open()
  }, [stream, onEnd])
  return useSyncExternalStore(stream?.subscribe ?? NONE, stream?.get ?? NOTHING)
}
