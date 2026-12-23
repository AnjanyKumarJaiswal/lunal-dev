/*
 * The page inside the app's terminal: xterm.js and the socket to core (the
 * protocol is in core/src/services/terminal-service.ts). One shell at a time;
 * another tab's is attached in its place, and core sends its recent output again.
 * scripts/build-terminal.mjs puts this and xterm.js into one HTML string.
 *
 * App → page: window.lunal({ type, ... }). Page → app: ReactNativeWebView.postMessage.
 */
;(() => {
  const THEMES = {
    dark: { background: '#111113', foreground: '#e4e4e7', cursor: '#ededed', cursorAccent: '#111113', selectionBackground: '#3a3a40' },
    light: {
      background: '#ffffff',
      foreground: '#171717',
      cursor: '#171717',
      cursorAccent: '#ffffff',
      selectionBackground: '#e6e6e8',
      white: '#71717a',
      brightWhite: '#52525b',
      yellow: '#a16207',
      brightYellow: '#ca8a04',
    },
  }
  // Over the app's own background and in its text color (its theme's), which the body has.
  const colorsOf = (theme) => {
    const { background, color } = document.body.style
    return { ...(THEMES[theme] || THEMES.dark), background, cursorAccent: background, foreground: color, cursor: color }
  }
  const ACK_BYTES = __ACK_BYTES__
  const MAX_WAIT_MS = 10000
  /** Touched or typed in this recently: a reconnect may wake a sandbox saved while idle. */
  const ACTIVE_MS = 120000
  /** Core takes messages up to 64 KB: a long paste goes in pieces. */
  const PIECE = 8000

  const post = (message) => window.ReactNativeWebView.postMessage(JSON.stringify(message))
  const between = (value, min, max) => Math.min(max, Math.max(min, value))
  const size = () => ({ cols: between(term.cols, 10, 500), rows: between(term.rows, 5, 200) })

  const term = new Terminal({
    cursorBlink: true,
    fontFamily: 'Menlo, "Roboto Mono", monospace',
    fontSize: 12,
    lineHeight: 1.2,
    scrollback: 3000,
    theme: colorsOf(document.body.dataset.theme),
  })
  const fit = new FitAddon.FitAddon()
  term.loadAddon(fit)
  term.loadAddon(
    new WebLinksAddon.WebLinksAddon((event, url) => {
      event.preventDefault()
      post({ type: 'link', url })
    }),
  )
  const box = document.getElementById('terminal')
  term.open(box)
  fit.fit()

  /** The shell on screen: { sid, url }. */
  let shell = null
  let socket = null
  let ready = false
  let tries = 0
  let timer = 0
  let lastActive = Date.now()
  /** Ctrl was pressed in the app's row: it goes with the next letter. */
  let ctrl = false
  let tokenAsked = 0
  let onToken = null

  const status = (state, message) => post({ type: 'status', sid: shell && shell.sid, state, message })
  const send = (message) => {
    if (socket && socket.readyState === 1) socket.send(JSON.stringify(message))
  }

  const detach = () => {
    clearTimeout(timer)
    const old = socket
    socket = null
    ready = false
    if (old) old.close()
  }

  const attach = () => {
    detach()
    if (!shell) return
    status('connecting')
    const ws = new WebSocket(shell.url)
    ws.binaryType = 'arraybuffer'
    socket = ws
    /** Until its first output, what was on screen stays. */
    let fresh = true
    let drawn = 0
    let taken = false
    let problem

    const clear = () => {
      fresh = false
      drawn = 0
      term.reset()
    }
    ws.onopen = () => {
      const asked = ++tokenAsked
      onToken = (id, token) => {
        if (id !== asked || socket !== ws) return
        onToken = null
        send({
          type: 'auth',
          token: token || '',
          terminal: shell.sid,
          ...size(),
          wake: Date.now() - lastActive < ACTIVE_MS,
          flow: true,
          direct: false,
        })
      }
      post({ type: 'token', id: asked })
    }
    ws.onmessage = (event) => {
      if (socket !== ws) return
      if (event.data instanceof ArrayBuffer) {
        if (fresh) clear()
        const bytes = new Uint8Array(event.data)
        term.write(bytes, () => {
          drawn += bytes.length
          if (drawn < ACK_BYTES || socket !== ws) return
          send({ type: 'ack', bytes: drawn })
          drawn = 0
        })
        return
      }
      let message
      try {
        message = JSON.parse(event.data)
      } catch {
        return
      }
      if (message.type === 'reset') clear()
      else if (message.type === 'ready') {
        if (fresh) clear()
        ready = true
        tries = 0
        problem = undefined
        status('ready')
        // The size may have changed while it connected.
        send({ type: 'resize', ...size() })
      } else if (message.type === 'reconnecting') {
        ready = false
        status('connecting')
      } else if (message.type === 'exit') {
        // The shell ended: a new one, straight away.
        ready = false
        tries = 0
      } else if (message.type === 'error') {
        ready = false
        taken = message.code === 'taken'
        problem = message.message
      }
    }
    ws.onclose = () => {
      if (socket !== ws) return
      socket = null
      ready = false
      if (taken) return status('elsewhere')
      status('connecting', problem)
      const wait = tries === 0 && !problem ? 0 : Math.min(500 * 2 ** tries, MAX_WAIT_MS)
      tries++
      timer = setTimeout(attach, wait)
    }
  }

  const input = (data) => {
    lastActive = Date.now()
    if (!ready) return
    for (let at = 0; at < data.length;) {
      let end = Math.min(at + PIECE, data.length)
      // Not between the two halves of an emoji.
      if (end < data.length && data.charCodeAt(end - 1) >= 0xd800 && data.charCodeAt(end - 1) <= 0xdbff) end--
      send({ type: 'input', data: data.slice(at, end) })
      at = end
    }
  }
  /** What Ctrl and a key send: the control characters. */
  const controlOf = (key) => {
    const code = key.toUpperCase().charCodeAt(0)
    if (code >= 64 && code <= 95) return String.fromCharCode(code - 64)
    return key === ' ' ? '\0' : key === '?' ? '\x7f' : key
  }
  term.onData((data) => {
    if (ctrl && data.length === 1) {
      data = controlOf(data)
      ctrl = false
      post({ type: 'ctrl-used' })
    }
    input(data)
  })
  term.onTitleChange((title) => post({ type: 'title', sid: shell && shell.sid, title: title.trim().slice(0, 120) }))

  const ARROWS = { up: 'A', down: 'B', right: 'C', left: 'D' }
  const pressKey = (key) => {
    if (ARROWS[key]) return input((term.modes.applicationCursorKeysMode ? '\x1bO' : '\x1b[') + ARROWS[key])
    term.input(key)
  }

  let resizing = 0
  new ResizeObserver(() => {
    clearTimeout(resizing)
    resizing = setTimeout(() => {
      if (!box.offsetParent) return
      fit.fit()
      send({ type: 'resize', ...size() })
    }, 60)
  }).observe(box)

  document.addEventListener(
    'touchstart',
    () => {
      const away = Date.now() - lastActive > ACTIVE_MS
      lastActive = Date.now()
      // Waiting to reconnect, and someone's back: now.
      if (away && !socket && shell) attach()
    },
    { capture: true, passive: true },
  )

  /** What's on screen, as text. */
  const screenText = () => {
    const buffer = term.buffer.active
    const lines = []
    for (let row = buffer.viewportY; row < buffer.viewportY + term.rows; row++) {
      const line = buffer.getLine(row)
      if (!line) continue
      const text = line.translateToString(true)
      if (line.isWrapped && lines.length) lines[lines.length - 1] += text
      else lines.push(text)
    }
    return lines.join('\n').trimEnd()
  }

  window.lunal = (message) => {
    switch (message.type) {
      case 'open':
        shell = { sid: message.sid, url: message.url }
        tries = 0
        lastActive = Date.now()
        term.reset()
        return attach()
      case 'token':
        return onToken && onToken(message.id, message.token)
      // Back in the app, or Try again: at once, and from scratch if the link may have died meanwhile.
      case 'retry':
        lastActive = Date.now()
        tries = 0
        return (message.force || !socket) && attach()
      case 'kill':
        send({ type: 'close' })
        shell = null
        return detach()
      case 'ctrl':
        ctrl = message.on
        return
      case 'key':
        return pressKey(message.key)
      case 'paste':
        return term.paste(message.text)
      case 'copy':
        return post({ type: 'copied', text: term.getSelection() || screenText() })
      case 'keyboard':
        return message.open ? term.focus() : term.blur()
      case 'theme':
        document.body.style.background = message.background
        document.body.style.color = message.foreground
        term.options.theme = colorsOf(message.theme)
        return
    }
  }
  post({ type: 'loaded' })
})()
