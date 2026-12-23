import { timingSafeEqual } from 'node:crypto'
import { createServer, type IncomingMessage, type Server } from 'node:http'
import type { AddressInfo } from 'node:net'
import type { Request } from 'express'
import { env } from '../config/env.js'
import { previewsArePublic } from '../lib/preview-url.js'
import { DESKTOP_PORT } from './desktop-access.js'
import { handlePreviewRequest, handlePreviewUpgrade } from './preview-gateway.js'

/*
 * Development only: previews for a phone on the same network. They're served
 * on *.preview.localhost, which on a phone is the phone itself. So a preview
 * asked for over this computer's network address gets a port of its own there
 * (its own origin, as each has), which hands on to the preview gateway.
 *
 * A hostname carries a preview's signature; an address can't. The link starts
 * with it instead (/__lunal/open/<signature>/…) and swaps it for a cookie, so
 * nobody else on the network can open the port. The desktop's links carry
 * their own ticket.
 */

const PRIVATE = /^(10\.|192\.168\.|172\.(1[6-9]|2\d|3[01])\.|169\.254\.)\d|\.local$/
const LABEL = /^[a-z0-9]+-(\d+)-([0-9a-f]+)$/
const OPEN = /^\/__lunal\/open\/([0-9a-f]+)(\/[^]*|\?[^]*)?$/

const same = (given: string, expected: string) =>
  given.length === expected.length && timingSafeEqual(Buffer.from(given), Buffer.from(expected))

/** Takes our cookie out of a request, for the previewed app not to see it; its value. */
const takeCookie = (req: IncomingMessage, name: string) => {
  const cookies = (req.headers.cookie ?? '')
    .split(';')
    .map((item) => item.trim())
    .filter(Boolean)
  const ours = cookies.find((item) => item.startsWith(`${name}=`))
  const rest = cookies.filter((item) => item !== ours)
  if (rest.length) req.headers.cookie = rest.join('; ')
  else delete req.headers.cookie
  return ours?.slice(name.length + 1) ?? ''
}

const servers = new Map<string, Promise<Server>>()

const listen = (server: Server, port: number, address: string) =>
  new Promise<Server>((resolve, reject) => {
    server.once('error', reject)
    server.listen(port, address, () => {
      server.off('error', reject)
      // The process ends without waiting for it.
      server.unref()
      resolve(server)
    })
  })

/** Serves one preview host at `address`, on the same port each time if it's free: that's where the app's storage is. */
export const servePreviewAt = (host: string, address: string) => {
  const key = `${address} ${host}`
  const running = servers.get(key)
  if (running) return running
  const [, port, signature] = LABEL.exec(host.split('.')[0]!) as unknown as [string, string, string]
  const cookie = `lunal_preview_${signature.slice(0, 8)}`
  const allowed = (req: IncomingMessage) => {
    const given = takeCookie(req, cookie)
    return Number(port) === DESKTOP_PORT || same(given, signature)
  }

  const make = () => {
    const server = createServer((req, res) => {
      const open = OPEN.exec(req.url ?? '')
      if (open && same(open[1]!, signature)) {
        // One slash: two would be another site's address.
        const to = `/${(open[2] ?? '').replace(/^[/\\]+/, '')}`
        return void res
          .writeHead(302, {
            location: to,
            'set-cookie': `${cookie}=${signature}; Path=/; HttpOnly; SameSite=Lax`,
            'cache-control': 'no-store',
          })
          .end()
      }
      if (!allowed(req)) return void res.writeHead(403, { 'content-type': 'text/plain' }).end('Open this from the task in Lunal.')
      req.headers.host = host
      if (!handlePreviewRequest(req, res)) res.writeHead(404).end()
    })
    server.on('upgrade', (req, socket, head) => {
      const ok = allowed(req)
      req.headers.host = host
      if (!ok || !handlePreviewUpgrade(req, socket, head)) socket.destroy()
    })
    return server
  }
  const usual = 42_000 + (Number.parseInt(signature.slice(0, 6), 16) % 5000)
  const started = listen(make(), usual, address).catch(() => listen(make(), 0, address))
  servers.set(key, started)
  started.catch(() => servers.delete(key))
  return started
}

/** A preview's link as whoever asked can open it: over the network when that's how they reached us. */
export const reachablePreview = async (req: Request, link: string) => {
  if (env.NODE_ENV === 'production' || previewsArePublic || !PRIVATE.test(req.hostname)) return link
  const address = (req.socket.localAddress ?? '').replace(/^::ffff:/, '')
  // Through a proxy on this computer: the network address isn't ours to know.
  if (!PRIVATE.test(address)) return link
  const url = new URL(link)
  const { port } = (await servePreviewAt(url.host, address)).address() as AddressInfo
  const [, target, signature] = LABEL.exec(url.hostname.split('.')[0]!) as unknown as [string, string, string]
  const path = Number(target) === DESKTOP_PORT ? `${url.pathname}${url.search}` : `/__lunal/open/${signature}`
  return `http://${address}:${port}${path}`
}
