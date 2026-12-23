import { afterEach, describe, expect, it, vi } from 'vitest'

const savedEnv = { ...process.env }

const restoreEnv = () => {
  for (const key of Object.keys(process.env)) {
    if (!(key in savedEnv)) delete process.env[key]
  }
  Object.assign(process.env, savedEnv)
}

const loadSlackClient = async (overrides: Record<string, string | undefined> = {}) => {
  vi.resetModules()
  restoreEnv()
  Object.assign(process.env, {
    SLACK_ENABLED: 'true',
    SLACK_CLIENT_ID: '123.456',
    SLACK_CLIENT_SECRET: 'super-secret-client-secret',
    SLACK_SIGNING_SECRET: 'super-secret-signing-secret',
    SLACK_REDIRECT_URL: 'https://app.lunal.test/slack/callback',
    ...overrides,
  })
  return import('../src/lib/slack-client.js')
}

afterEach(() => {
  restoreEnv()
  vi.restoreAllMocks()
  vi.unstubAllGlobals()
  vi.resetModules()
})

describe('Slack API client', () => {
  it('builds an authorize URL with required scopes plus recognized optional scopes only', async () => {
    const client = await loadSlackClient()
    const raw = client.slackAuthorizeUrl('state-123', ['files:read', 'admin', 'channels:history', 'files:read'])
    const url = new URL(raw)
    expect(url.origin + url.pathname).toBe('https://slack.com/oauth/v2/authorize')
    expect(url.searchParams.get('client_id')).toBe('123.456')
    expect(url.searchParams.get('redirect_uri')).toBe('https://app.lunal.test/slack/callback')
    expect(url.searchParams.get('state')).toBe('state-123')
    const scopes = (url.searchParams.get('scope') ?? '').split(',')
    expect(scopes).toContain('app_mentions:read')
    expect(scopes).toContain('chat:write')
    expect(scopes).toContain('im:history')
    expect(scopes).toContain('files:read')
    expect(scopes).toContain('channels:history')
    expect(scopes).not.toContain('admin')
    expect(scopes).not.toContain('groups:history')
    expect(new Set(scopes).size).toBe(scopes.length)
  })

  it('exchanges an OAuth code via form-encoded POST and parses workspace metadata', async () => {
    const fetchMock = vi.fn().mockResolvedValue(
      new Response(
        JSON.stringify({
          ok: true,
          access_token: ['xoxb', 'test', '123456', 'fake'].join('-'),
          token_type: 'bot',
          scope: 'chat:write,app_mentions:read,channels:read',
          bot_user_id: 'U_BOT',
          app_id: 'A_APP',
          is_enterprise_install: false,
          team: { id: 'T_TEAM', name: 'Acme Workspace' },
        }),
        { status: 200, headers: { 'Content-Type': 'application/json' } },
      ),
    )
    vi.stubGlobal('fetch', fetchMock)

    const client = await loadSlackClient()
    const result = await client.exchangeSlackOAuthCode('oauth-code-1')
    expect(fetchMock).toHaveBeenCalledTimes(1)
    const [url, init] = fetchMock.mock.calls[0] as [string, RequestInit]
    expect(url).toBe('https://slack.com/api/oauth.v2.access')
    expect(init.method).toBe('POST')
    expect(init.headers).toEqual({ 'Content-Type': 'application/x-www-form-urlencoded' })
    expect(String(init.body)).toContain('code=oauth-code-1')
    expect(String(init.body)).toContain('client_id=123.456')

    expect(result).toEqual({
      accessToken: ['xoxb', 'test', '123456', 'fake'].join('-'),
      tokenType: 'bot',
      scope: 'chat:write,app_mentions:read,channels:read',
      grantedScopes: ['app_mentions:read', 'channels:read', 'chat:write'],
      botUserId: 'U_BOT',
      appId: 'A_APP',
      team: { id: 'T_TEAM', name: 'Acme Workspace' },
      enterprise: null,
      isEnterpriseInstall: false,
    })
  })

  it('classifies revoked tokens and rate limits without leaking token values', async () => {
    const secretToken = ['xoxb', 'test', '99999999', 'notarealtoken'].join('-')
    const fetchMock = vi
      .fn()
      .mockResolvedValueOnce(
        new Response(JSON.stringify({ ok: false, error: 'token_revoked' }), { status: 200 }),
      )
      .mockResolvedValueOnce(
        new Response(JSON.stringify({ ok: false, error: 'ratelimited' }), {
          status: 429,
          headers: { 'Retry-After': '12' },
        }),
      )
    vi.stubGlobal('fetch', fetchMock)

    const client = await loadSlackClient()

    await expect(client.slackAuthTest(secretToken)).rejects.toMatchObject({
      name: 'SlackError',
      code: 'token_revoked',
      isRevokedToken: true,
    })
    try {
      await client.slackAuthTest(secretToken)
    } catch (error) {
      expect(String(error)).not.toContain(secretToken)
    }

    await fetchMock.mockResolvedValueOnce(
      new Response(JSON.stringify({ ok: false, error: 'ratelimited' }), {
        status: 429,
        headers: { 'Retry-After': '12' },
      }),
    )
    await expect(client.slackAuthRevoke(secretToken)).rejects.toMatchObject({
      name: 'SlackError',
      code: 'ratelimited',
      status: 429,
      isRevokedToken: false,
      retryAfterSec: 12,
    })
  })

  it('paginates conversations.list and maps Slack Connect flags on conversations.info', async () => {
    const fetchMock = vi
      .fn()
      .mockResolvedValueOnce(
        new Response(
          JSON.stringify({
            ok: true,
            channels: [{ id: 'C1', name: 'eng', is_member: true, is_channel: true }],
            response_metadata: { next_cursor: 'page2' },
          }),
          { status: 200 },
        ),
      )
      .mockResolvedValueOnce(
        new Response(
          JSON.stringify({
            ok: true,
            channels: [{ id: 'C2', name: 'shared', is_member: true, is_ext_shared: true, is_shared: true }],
            response_metadata: { next_cursor: '' },
          }),
          { status: 200 },
        ),
      )
      .mockResolvedValueOnce(
        new Response(
          JSON.stringify({
            ok: true,
            channel: {
              id: 'G1',
              name: 'private-team',
              is_private: true,
              is_member: false,
              is_org_shared: true,
              is_group: true,
            },
          }),
          { status: 200 },
        ),
      )
    vi.stubGlobal('fetch', fetchMock)

    const client = await loadSlackClient()
    const list = await client.slackConversationsList('xoxb-test-token')
    expect(list).toHaveLength(2)
    expect(list[0]).toMatchObject({ id: 'C1', name: 'eng', isMember: true, isShared: false })
    expect(list[1]).toMatchObject({ id: 'C2', name: 'shared', isExtShared: true, isShared: true })
    expect(String(fetchMock.mock.calls[1]?.[0])).toContain('cursor=page2')

    const info = await client.slackConversationsInfo('xoxb-test-token', 'G1')
    expect(info).toMatchObject({
      id: 'G1',
      name: 'private-team',
      isPrivate: true,
      isMember: false,
      isOrgShared: true,
      isGroup: true,
    })
  })
})
