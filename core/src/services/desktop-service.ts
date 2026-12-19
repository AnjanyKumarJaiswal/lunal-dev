import { randomUUID } from 'node:crypto'
import { desktopPassword } from '../lib/crypto.js'
import { conflict, HttpError } from '../lib/http-error.js'
import { prisma } from '../lib/prisma.js'
import { taskSandbox } from './task-service.js'
import { DESKTOP_PORT, DESKTOP_USER, desktopLinkPrefix } from './desktop-access.js'
import { DESKTOP_DIR as DIR, installCommand } from './desktop-install.js'
import { previewOrigin } from './preview-gateway.js'
import { callSandbox } from './daemon-service.js'

export { DESKTOP_PORT }

/*
 * A desktop in the task's sandbox, for people (streamed to the browser) and
 * for agents (screenshots and input). Everything goes through the sandbox's
 * daemon (commands, and the stream like any preview), so it works the same on
 * every provider and nothing in the sandbox is exposed:
 *
 *   KasmVNC on DESKTOP_PORT: the virtual screen (:99) and its stream in one,
 *   │ with its own web viewer, behind a password
 *   ├─ XFCE (taskbar, Thunar files, Mousepad, terminal), window effects off
 *   └─ Chromium
 *        └─ the daemon ─ our preview gateway (checks the ticket, adds the
 *           password) ─ KasmVNC's viewer, framed in the web app
 *
 * KasmVNC sends only what changed, in parallel, at a quality that drops while
 * things move and sharpens when they stop, which keeps it smooth on small VMs.
 *
 * The sandbox image has it installed (off until first opened: a couple of
 * seconds to start); other images install it on first use, about a minute.
 */

const DISPLAY = ':99'
/** The starting size; the viewer resizes the screen to fit its panel. */
const WIDTH = 1280
const HEIGHT = 800
const START_TIMEOUT_MS = 300_000

/** Installs what's missing, then starts each piece that isn't already running. Idempotent. */
const startCommand = (password: string) => `
set -u
${installCommand()}
export DISPLAY=${DISPLAY}
# Chromium's JavaScript engine reserves address space up front, which small
# VMs without swap refuse ("V8 process OOM"): allow overcommit, add swap.
[ "$(cat /proc/sys/vm/overcommit_memory 2>/dev/null)" = 1 ] || $SUDO sysctl -qw vm.overcommit_memory=1 >/dev/null 2>&1 || true
if [ -z "$(swapon --show=NAME --noheadings 2>/dev/null)" ] && [ "$(awk '/MemTotal/ {print $2}' /proc/meminfo)" -lt 1500000 ]; then
  { [ -f /swapfile ] || { $SUDO fallocate -l 1G /swapfile && $SUDO chmod 600 /swapfile && $SUDO mkswap -q /swapfile; }; } >/dev/null 2>&1
  $SUDO swapon /swapfile >/dev/null 2>&1 || true
fi
# Chromium needs these in a container however it's opened (our launch, the
# dock, the menu): Debian's launcher reads extra flags from /etc/chromium.d.
[ -f /etc/chromium.d/lunal ] || printf '%s\\n' 'export CHROMIUM_FLAGS="$CHROMIUM_FLAGS --no-sandbox --test-type --disable-dev-shm-usage --disable-gpu"' \\
  | $SUDO tee /etc/chromium.d/lunal >/dev/null 2>&1 || true
# XFCE's panel asks how to set itself up on first start, in a dialog nobody
# is there to answer: give it the default layout (a top bar and a bottom dock).
X=$HOME/.config/xfce4/xfconf/xfce-perchannel-xml; mkdir -p $X
[ -f $X/xfce4-panel.xml ] || cp /etc/xdg/xfce4/panel/default.xml $X/xfce4-panel.xml 2>/dev/null || true
# Dark look, and no screen blanking or lock (it would hide the desktop).
[ -f $X/xsettings.xml ] || cat > $X/xsettings.xml <<'XML'
<?xml version="1.0" encoding="UTF-8"?>
<channel name="xsettings" version="1.0">
  <property name="Net" type="empty">
    <property name="ThemeName" type="string" value="Adwaita-dark"/>
    <property name="IconThemeName" type="string" value="Adwaita"/>
  </property>
</channel>
XML
[ -f $X/xfce4-screensaver.xml ] || cat > $X/xfce4-screensaver.xml <<'XML'
<?xml version="1.0" encoding="UTF-8"?>
<channel name="xfce4-screensaver" version="1.0">
  <property name="saver" type="empty"><property name="enabled" type="bool" value="false"/></property>
  <property name="lock" type="empty"><property name="enabled" type="bool" value="false"/></property>
</channel>
XML
# A wallpaper instead of plain black: a soft dark gradient (xfdesktop draws it, no image file,
# so there's nothing to download and little to stream). Keyed by monitor name, which differs
# by xfdesktop version and display: KasmVNC's output is VNC-0; older xfdesktop uses monitor0.
[ -f $X/xfce4-desktop.xml ] || {
  backdrop() { printf '%s\\n' \\
    "      <property name=\\"monitor$1\\" type=\\"empty\\"><property name=\\"workspace0\\" type=\\"empty\\">" \\
    '        <property name="image-style" type="int" value="0"/>' \\
    '        <property name="color-style" type="int" value="1"/>' \\
    '        <property name="rgba1" type="array"><value type="double" value="0.13"/><value type="double" value="0.14"/><value type="double" value="0.22"/><value type="double" value="1"/></property>' \\
    '        <property name="rgba2" type="array"><value type="double" value="0.05"/><value type="double" value="0.05"/><value type="double" value="0.07"/><value type="double" value="1"/></property>' \\
    '      </property></property>'; }
  {
    printf '%s\\n' '<?xml version="1.0" encoding="UTF-8"?>' '<channel name="xfce4-desktop" version="1.0">' '  <property name="backdrop" type="empty">' '    <property name="screen0" type="empty">'
    for m in VNC-0 0 screen default; do backdrop $m; done
    printf '%s\\n' '    </property>' '  </property>' '</channel>'
  } > $X/xfce4-desktop.xml
}
# No window effects (shadows, transparency): without a GPU they cost CPU, and
# every changed pixel has to be streamed.
[ -f $X/xfwm4.xml ] || cat > $X/xfwm4.xml <<'XML'
<?xml version="1.0" encoding="UTF-8"?>
<channel name="xfwm4" version="1.0">
  <property name="general" type="empty">
    <property name="use_compositing" type="bool" value="false"/>
  </property>
</channel>
XML
running() { [ -f $D/$1.pid ] && kill -0 "$(cat $D/$1.pid)" 2>/dev/null; }
start() { name=$1; shift; running $name || { setsid nohup "$@" > $D/$name.log 2>&1 < /dev/null & echo $! > $D/$name.pid; }; }

# A screen this script didn't start holds the display and the port: an earlier
# version's (Xvfb, x11vnc and websockify, or a KasmVNC kept elsewhere). Retire
# it; the session and browser on it go too, and restart below.
if ! running xvnc && xdpyinfo >/dev/null 2>&1; then
  for p in Xvnc Xvfb x11vnc websockify xfce4-session; do pkill -x $p 2>/dev/null; done
  sleep 1
fi
running xvnc || rm -f /tmp/.X${DISPLAY.slice(1)}-lock /tmp/.X11-unix/X${DISPLAY.slice(1)}
printf '%s\\n%s\\n' ${shellQuote(password)} ${shellQuote(password)} | kasmvncpasswd -u ${DESKTOP_USER} -w $D/kasmpasswd >/dev/null 2>&1
start xvnc Xvnc ${DISPLAY} -geometry ${WIDTH}x${HEIGHT} -depth 24 -interface 127.0.0.1 -websocketPort ${DESKTOP_PORT} \\
  -httpd /usr/share/kasmvnc/www -sslOnly 0 -SecurityTypes None -KasmPasswordFile $D/kasmpasswd -AlwaysShared -nolisten tcp
for i in $(seq 50); do xdpyinfo >/dev/null 2>&1 && break; sleep 0.1; done
xdpyinfo >/dev/null 2>&1 || { echo "The desktop server didn't start: $(tail -c 300 $D/xvnc.log)" >&2; exit 1; }
# Desktops started before we used XFCE ran fluxbox: replace it.
pkill -x fluxbox 2>/dev/null || true
# A new session must start clean: pieces left from one that died (a panel, the
# settings store) would fight the new ones over the tray and the theme.
if ! pgrep -x xfce4-session >/dev/null 2>&1; then
  # Exact process names only: pkill -f would match this script's own text.
  for p in xfce4-panel xfdesktop xfwm4 xfsettingsd xfconfd xfce4-notifyd Thunar; do pkill -x $p 2>/dev/null; done
  sleep 0.5
  rm -f $D/wm.pid; start wm dbus-launch --exit-with-session xfce4-session
fi
for i in $(seq 100); do pgrep -x xfwm4 >/dev/null 2>&1 && break; sleep 0.1; done
# The browser, unless it's open: /usr/bin/chromium is a launcher that exits, so
# look for the browser itself. No sandbox (containers lack the namespaces it
# needs), small /dev/shm. Maximized, so the window manager fits it on screen
# (an explicit 0,0 position put its title bar above the top edge).
if ! pgrep -f -- "--user-data-dir=$D/chromium" >/dev/null 2>&1; then
  rm -f $D/chromium/Singleton*
  setsid nohup chromium --no-sandbox --test-type --disable-dev-shm-usage --disable-gpu --no-first-run \\
    --no-default-browser-check --user-data-dir=$D/chromium --start-maximized about:blank > $D/browser.log 2>&1 < /dev/null &
fi
for i in $(seq 50); do (echo > /dev/tcp/127.0.0.1/${DESKTOP_PORT}) 2>/dev/null && { echo READY; exit 0; }; sleep 0.1; done
echo "The desktop stream didn't start: $(tail -c 300 $D/xvnc.log)" >&2; exit 1
`

/** Single-quotes a string for POSIX shells. */
const shellQuote = (value: string) => `'${value.replaceAll("'", `'\\''`)}'`

const exec = (userId: string, sandboxId: string, command: string, timeoutMs: number) =>
  callSandbox(userId, sandboxId, 'exec', { command, timeoutMs }, { timeoutMs: timeoutMs + 10_000 })

/** The task's live sandbox, or why there isn't one. */
const liveSandbox = async (userId: string, taskId: string) => {
  const task = await prisma.task.findFirst({ where: { id: taskId, userId }, include: { sandbox: true } })
  if (!task) throw new HttpError(404, 'not_found', 'Task not found.')
  const sandbox = task.sandbox
  // Saved and removed while idle: brought back, work and all.
  if (!sandbox || sandbox.status === 'TERMINATED' || sandbox.status === 'ERROR') return taskSandbox(userId, taskId)
  return sandbox
}

export interface DesktopSession {
  /** KasmVNC's viewer, on the sandbox's own origin, to frame. Works for 12 hours, reconnects included. */
  url: string
}

/** The viewer's settings, as URL parameters. */
const viewerParams = (prefix: string) =>
  new URLSearchParams({
    autoconnect: '1',
    path: `${prefix.slice(1)}/websockify`,
    // The screen takes the panel's size: crisp, nothing scaled.
    resize: 'remote',
    // Framed viewers hand the clipboard to the page by default; let it reach
    // the desktop directly (browsers that allow reading it sync it as you go).
    clipboard_up: '1',
    clipboard_down: '1',
    clipboard_seamless: '1',
    enable_webp: '1',
    // Minutes without input before it lets go of the stream.
    idle_disconnect: '480',
  })

/** Starts the task's desktop if needed and returns the link to its viewer. */
export const startDesktop = async (userId: string, taskId: string): Promise<DesktopSession> => {
  const sandbox = await liveSandbox(userId, taskId)
  const started = await exec(userId, sandbox.id, startCommand(desktopPassword(sandbox.id)), START_TIMEOUT_MS)
  if (started.exitCode !== 0 || !started.stdout.includes('READY')) {
    throw new HttpError(502, 'desktop_failed', (started.stderr || started.stdout).trim().slice(-600) || "Couldn't start the desktop.")
  }
  const prefix = desktopLinkPrefix(userId, sandbox.id)
  return { url: `${previewOrigin(sandbox.id, DESKTOP_PORT)}${prefix}/vnc.html?${viewerParams(prefix)}` }
}

/**
 * Shuts the desktop down: the browser, the session and everything open on it,
 * then the screen. The next start begins fresh.
 */
export const stopDesktop = async (userId: string, taskId: string) => {
  const sandbox = await liveSandbox(userId, taskId)
  const result = await exec(
    userId,
    sandbox.id,
    `D=${DIR}
# The bracket keeps pkill -f from matching this script's own text.
pkill -f -- "--user-data-dir=$D/chromiu[m]" 2>/dev/null
for p in xfce4-session xfce4-panel xfdesktop xfwm4 xfsettingsd xfconfd xfce4-notifyd xfce4-terminal Thunar mousepad; do pkill -x $p 2>/dev/null; done
[ -f $D/xvnc.pid ] && kill "$(cat $D/xvnc.pid)" 2>/dev/null
pkill -x Xvnc 2>/dev/null
for i in $(seq 30); do pgrep -x Xvnc >/dev/null 2>&1 || break; sleep 0.1; done
pkill -9 -x Xvnc 2>/dev/null
rm -f $D/*.pid /tmp/.X${DISPLAY.slice(1)}-lock /tmp/.X11-unix/X${DISPLAY.slice(1)}
exit 0`,
    30_000,
  )
  if (result.exitCode !== 0) throw new HttpError(502, 'desktop_failed', "Couldn't stop the desktop.")
}

// ---- Agent computer use: screenshots and input, through plain commands ----

const onDisplay = (command: string) => `export DISPLAY=${DISPLAY}; ${command}`

const ensureDesktopRunning = async (userId: string, sandboxId: string) => {
  const check = await exec(userId, sandboxId, onDisplay('xdpyinfo >/dev/null 2>&1 && echo UP'), 15_000)
  if (!check.stdout.includes('UP')) throw conflict('desktop_not_running', 'Start the desktop first.')
}

/** A JPEG of the whole screen, base64, with the screen's size (the viewer may have resized it). */
export const desktopScreenshot = async (userId: string, taskId: string) => {
  const sandbox = await liveSandbox(userId, taskId)
  await ensureDesktopRunning(userId, sandbox.id)
  // Written to a file and read back: a screenshot can be bigger than a command's output may be.
  const file = `${DIR}/screenshot-${randomUUID()}.jpg`
  const shot = await exec(
    userId,
    sandbox.id,
    onDisplay(`xdpyinfo | awk '/dimensions:/ {print $2; exit}' && import -window root -quality 70 jpg:${file}`),
    30_000,
  )
  const [width, height] = shot.stdout.trim().split('x').map(Number)
  const read = shot.exitCode === 0 ? await callSandbox(userId, sandbox.id, 'fs.read', { path: file, maxBytes: 10 * 1024 * 1024 }) : null
  void exec(userId, sandbox.id, `rm -f ${file}`, 10_000).catch(() => {})
  const base64 = read?.type === 'file' && !read.tooLarge ? read.base64 : ''
  if (!base64 || !width || !height) throw new HttpError(502, 'screenshot_failed', "Couldn't take a screenshot.")
  return { mime: 'image/jpeg', base64, width, height }
}

export type DesktopAction =
  | { type: 'click'; x: number; y: number; button?: 'left' | 'middle' | 'right'; double?: boolean }
  | { type: 'move'; x: number; y: number }
  | { type: 'drag'; x: number; y: number; toX: number; toY: number }
  | { type: 'scroll'; x: number; y: number; dy: number }
  | { type: 'type'; text: string }
  | { type: 'key'; keys: string }

const BUTTONS = { left: 1, middle: 2, right: 3 } as const

/** xdotool for one action. It keeps the pointer on screen, whatever its size. */
const actionCommand = (action: DesktopAction) => {
  const xy = (x: number, y: number) => `${Math.round(Math.max(0, x))} ${Math.round(Math.max(0, y))}`
  switch (action.type) {
    case 'click':
      return `xdotool mousemove ${xy(action.x, action.y)} click ${action.double ? '--repeat 2 ' : ''}${BUTTONS[action.button ?? 'left']}`
    case 'move':
      return `xdotool mousemove ${xy(action.x, action.y)}`
    case 'drag':
      return `xdotool mousemove ${xy(action.x, action.y)} mousedown 1 mousemove ${xy(action.toX, action.toY)} mouseup 1`
    case 'scroll': {
      const clicks = Math.min(50, Math.max(1, Math.round(Math.abs(action.dy))))
      return `xdotool mousemove ${xy(action.x, action.y)} click --repeat ${clicks} ${action.dy < 0 ? 4 : 5}`
    }
    case 'type':
      return `xdotool type --delay 8 -- ${shellQuote(action.text)}`
    case 'key':
      return `xdotool key -- ${action.keys
        .split(/\s+/)
        .filter(Boolean)
        .map(shellQuote)
        .join(' ')}`
  }
}

export const desktopAction = async (userId: string, taskId: string, action: DesktopAction) => {
  const sandbox = await liveSandbox(userId, taskId)
  const result = await exec(userId, sandbox.id, onDisplay(actionCommand(action)), 30_000)
  if (result.exitCode !== 0) {
    const reason = (result.stderr || result.stdout).trim()
    if (/Can't open display|cannot open display/i.test(reason)) throw conflict('desktop_not_running', 'Start the desktop first.')
    throw new HttpError(400, 'action_failed', reason.slice(-300) || 'The action failed.')
  }
}
