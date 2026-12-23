/*
 * Puts xterm.js (web's copy, so both draw the same) and terminal-page.js into
 * one page, as a string the app loads: nothing is fetched, so the terminal opens
 * offline-fast and only ever runs this code. Run it after changing the page or
 * updating xterm:  node scripts/build-terminal.mjs
 */
import { readFileSync, writeFileSync } from 'node:fs'

const read = (path) => readFileSync(new URL(path, import.meta.url), 'utf8')
const xterm = (path) => read(`../../web/node_modules/@xterm/${path}`)
// Its source map isn't here, and nothing in a script may close its tag.
const script = (code) =>
  `<script>${code
    .replace(/^\/\/# sourceMappingURL=.*$/gm, '')
    .replace(/<\/script/gi, '<\\/script')
    .trim()}</script>`

const ackBytes = /FLOW_ACK_BYTES = ([\d_ *]+)/.exec(read('../../shared/src/terminal-flow.ts'))?.[1]
if (!ackBytes) throw new Error('FLOW_ACK_BYTES has moved: look for it in shared/src.')

const html = [
  '<!doctype html><html><head><meta charset="utf-8">',
  '<meta name="viewport" content="width=device-width,initial-scale=1,maximum-scale=1,user-scalable=no">',
  // Only what's in the page runs, and it can only open sockets.
  `<meta http-equiv="Content-Security-Policy" content="default-src 'none'; script-src 'unsafe-inline'; style-src 'unsafe-inline'; connect-src ws: wss:">`,
  `<style>${xterm('xterm/css/xterm.css')}
html,body{margin:0;height:100%;overflow:hidden;-webkit-text-size-adjust:100%;-webkit-tap-highlight-color:transparent}
#terminal{position:absolute;inset:6px 4px 2px 8px}
.xterm .xterm-viewport{background-color:transparent!important;scrollbar-width:none}
.xterm .xterm-viewport::-webkit-scrollbar{display:none}</style></head>`,
  '<body data-theme="__THEME__" style="background:__BACKGROUND__;color:__FOREGROUND__"><div id="terminal"></div>',
  script(xterm('xterm/lib/xterm.js')),
  script(xterm('addon-fit/lib/addon-fit.js')),
  script(xterm('addon-web-links/lib/addon-web-links.js')),
  script(read('terminal-page.js').replace('__ACK_BYTES__', () => ackBytes)),
  '</body></html>',
].join('\n')

writeFileSync(
  new URL('../src/components/tasks/terminal.generated.ts', import.meta.url),
  `// Made by scripts/build-terminal.mjs: don't edit. Contains xterm.js, (c) 2017-2022 The xterm.js authors, MIT license.
export const TERMINAL_HTML = ${JSON.stringify(html)}
`,
)
console.log(`terminal.generated.ts: ${Math.round(html.length / 1024)} KB`)
