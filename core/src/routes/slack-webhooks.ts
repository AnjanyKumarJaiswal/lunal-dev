import express, { Router } from 'express'
import { slackEnabled } from '../config/env.js'
import { verifySlackRequestSignature } from '../lib/slack-signature.js'
import { createSlackLinkChallenge } from '../services/slack-link-service.js'

export const slackWebhooksRouter = Router()

const ephemeral = (text: string) => ({
  response_type: 'ephemeral' as const,
  text,
})

/**
 * Slack ingress router. Signature verification requires exact raw bytes, so
 * this router parses its own bodies and MUST be mounted before express.json().
 */
slackWebhooksRouter.post(
  '/commands',
  express.raw({ type: 'application/x-www-form-urlencoded', limit: '100kb' }),
  async (req, res) => {
    if (!slackEnabled) {
      res.status(503).json(ephemeral('Lunal Slack integration is not enabled on this server.'))
      return
    }

    if (
      !Buffer.isBuffer(req.body) ||
      !verifySlackRequestSignature({
        rawBody: req.body,
        timestamp: req.header('x-slack-request-timestamp'),
        signature: req.header('x-slack-signature'),
      })
    ) {
      res.status(401).json({ error: { code: 'invalid_signature', message: 'Slack request verification failed.' } })
      return
    }

    const params = new URLSearchParams(req.body.toString('utf8'))
    const command = (params.get('command') ?? '').trim().toLowerCase()
    const subcommand = (params.get('text') ?? '').trim().toLowerCase()
    const slackTeamId = (params.get('team_id') ?? '').trim()
    const slackUserId = (params.get('user_id') ?? '').trim()
    const slackUsername = (params.get('user_name') ?? '').trim() || null

    if (!slackTeamId || !slackUserId) {
      res.status(400).json(ephemeral('Missing Slack workspace or user identifier.'))
      return
    }

    if (command !== '/lunal') {
      res.json(ephemeral('Unsupported command. Try `/lunal link`.'))
      return
    }

    if (subcommand === 'link') {
      const result = await createSlackLinkChallenge({
        slackTeamId,
        slackUserId,
        slackUsername,
      })

      if (!result.ok) {
        if (result.reason === 'reconnect_required') {
          res.json(
            ephemeral(
              'This workspace connection needs to be reauthorized by a Lunal integration admin before linking accounts.',
            ),
          )
          return
        }
        res.json(
          ephemeral('This Slack workspace is not connected to Lunal. Ask a workspace admin to install and connect it.'),
        )
        return
      }

      res.json(
        ephemeral(
          `Open this single-use link (valid for 10 minutes) to connect your Slack account to Lunal:\n${result.linkUrl}\nDo not share this link with anyone.`,
        ),
      )
      return
    }

    res.json(ephemeral('Available command: `/lunal link` — connect your Slack account to your Lunal account.'))
  },
)
