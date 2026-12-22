import { createHmac, timingSafeEqual } from 'node:crypto'
import { env } from '../config/env.js'

/** Slack recommends rejecting signed requests older or newer than 5 minutes. */
export const SLACK_SIGNATURE_MAX_AGE_SECONDS = 5 * 60

const SIGNATURE_PREFIX = 'v0='
const TIMESTAMP_PATTERN = /^\d{1,12}$/
const HEX_SHA256_PATTERN = /^[0-9a-f]{64}$/i

export interface SlackSignatureInput {
  rawBody: Buffer
  timestamp: string | undefined
  signature: string | undefined
  signingSecret?: string
  nowMs?: number
}

/**
 * Verifies Slack's `X-Slack-Signature` (`v0=<hex>`) over exact raw request
 * bytes and enforces the 5-minute replay window using constant-time comparison.
 */
export const verifySlackRequestSignature = (input: SlackSignatureInput): boolean => {
  const secret = input.signingSecret ?? env.SLACK_SIGNING_SECRET
  if (!secret || !Buffer.isBuffer(input.rawBody)) return false
  if (!input.timestamp || !TIMESTAMP_PATTERN.test(input.timestamp)) return false
  if (!input.signature || !input.signature.startsWith(SIGNATURE_PREFIX)) return false

  const timestampSec = Number(input.timestamp)
  if (!Number.isSafeInteger(timestampSec)) return false

  const nowSec = Math.floor((input.nowMs ?? Date.now()) / 1000)
  if (Math.abs(nowSec - timestampSec) > SLACK_SIGNATURE_MAX_AGE_SECONDS) return false

  const givenHex = input.signature.slice(SIGNATURE_PREFIX.length)
  if (!HEX_SHA256_PATTERN.test(givenHex)) return false

  const expectedHex = createHmac('sha256', secret)
    .update(`v0:${input.timestamp}:`)
    .update(input.rawBody)
    .digest('hex')

  const given = Buffer.from(givenHex, 'hex')
  const expected = Buffer.from(expectedHex, 'hex')
  return given.length === expected.length && timingSafeEqual(given, expected)
}
