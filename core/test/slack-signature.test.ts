import { createHmac } from 'node:crypto'
import { describe, expect, it } from 'vitest'
import {
  SLACK_SIGNATURE_MAX_AGE_SECONDS,
  verifySlackRequestSignature,
} from '../src/lib/slack-signature.js'

const SECRET = 'test-slack-signing-secret'

const sign = (rawBody: Buffer, timestamp: string, secret = SECRET) =>
  `v0=${createHmac('sha256', secret).update(`v0:${timestamp}:`).update(rawBody).digest('hex')}`

describe('verifySlackRequestSignature', () => {
  const nowMs = 1_700_000_000_000
  const nowSec = Math.floor(nowMs / 1000)
  const rawBody = Buffer.from('team_id=T123&user_id=U456&command=%2Flunal&text=link')

  it('accepts a valid signature within the 5-minute window over exact raw bytes', () => {
    const timestamp = String(nowSec - 120)
    expect(
      verifySlackRequestSignature({
        rawBody,
        timestamp,
        signature: sign(rawBody, timestamp),
        signingSecret: SECRET,
        nowMs,
      }),
    ).toBe(true)

    // Future within 5 minutes is also accepted (minor clock skew).
    const futureTs = String(nowSec + 60)
    expect(
      verifySlackRequestSignature({
        rawBody,
        timestamp: futureTs,
        signature: sign(rawBody, futureTs),
        signingSecret: SECRET,
        nowMs,
      }),
    ).toBe(true)
  })

  it('rejects tampered raw bodies even with tiny whitespace changes', () => {
    const timestamp = String(nowSec)
    const signature = sign(rawBody, timestamp)
    const tampered = Buffer.from(`${rawBody.toString('utf8')} `)
    expect(
      verifySlackRequestSignature({
        rawBody: tampered,
        timestamp,
        signature,
        signingSecret: SECRET,
        nowMs,
      }),
    ).toBe(false)
  })

  it('rejects stale and far-future timestamps outside the replay window', () => {
    const stale = String(nowSec - SLACK_SIGNATURE_MAX_AGE_SECONDS - 1)
    expect(
      verifySlackRequestSignature({
        rawBody,
        timestamp: stale,
        signature: sign(rawBody, stale),
        signingSecret: SECRET,
        nowMs,
      }),
    ).toBe(false)

    const farFuture = String(nowSec + SLACK_SIGNATURE_MAX_AGE_SECONDS + 1)
    expect(
      verifySlackRequestSignature({
        rawBody,
        timestamp: farFuture,
        signature: sign(rawBody, farFuture),
        signingSecret: SECRET,
        nowMs,
      }),
    ).toBe(false)
  })

  it('rejects missing, malformed, wrong-secret, or wrong-length signatures and timestamps', () => {
    const timestamp = String(nowSec)
    const valid = sign(rawBody, timestamp)

    expect(
      verifySlackRequestSignature({
        rawBody,
        timestamp,
        signature: sign(rawBody, timestamp, 'wrong-secret'),
        signingSecret: SECRET,
        nowMs,
      }),
    ).toBe(false)

    expect(
      verifySlackRequestSignature({ rawBody, timestamp: undefined, signature: valid, signingSecret: SECRET, nowMs }),
    ).toBe(false)
    expect(
      verifySlackRequestSignature({ rawBody, timestamp: 'not-a-number', signature: valid, signingSecret: SECRET, nowMs }),
    ).toBe(false)
    expect(
      verifySlackRequestSignature({ rawBody, timestamp: '-100', signature: valid, signingSecret: SECRET, nowMs }),
    ).toBe(false)
    expect(
      verifySlackRequestSignature({ rawBody, timestamp, signature: undefined, signingSecret: SECRET, nowMs }),
    ).toBe(false)
    expect(
      verifySlackRequestSignature({
        rawBody,
        timestamp,
        signature: valid.replace('v0=', 'v1='),
        signingSecret: SECRET,
        nowMs,
      }),
    ).toBe(false)
    expect(
      verifySlackRequestSignature({
        rawBody,
        timestamp,
        signature: 'v0=deadbeef',
        signingSecret: SECRET,
        nowMs,
      }),
    ).toBe(false)
    expect(
      verifySlackRequestSignature({
        rawBody,
        timestamp,
        signature: valid,
        signingSecret: '',
        nowMs,
      }),
    ).toBe(false)
  })
})
