import { AwsClient } from 'aws4fetch'
import { env } from '../config/env.js'

/*
 * Cloudflare R2, through its S3 API: files users upload. The bucket stays
 * private; core reads objects back and serves them to their owner.
 */

const client =
  env.R2_ACCOUNT_ID && env.R2_ACCESS_KEY_ID && env.R2_SECRET_ACCESS_KEY && env.R2_BUCKET
    ? new AwsClient({ accessKeyId: env.R2_ACCESS_KEY_ID, secretAccessKey: env.R2_SECRET_ACCESS_KEY, service: 's3', region: 'auto' })
    : null

/** All four R2 settings are present. */
export const r2Enabled = client !== null

const url = (key: string) =>
  `https://${env.R2_ACCOUNT_ID}.r2.cloudflarestorage.com/${env.R2_BUCKET}/${key.split('/').map(encodeURIComponent).join('/')}`

const send = async (key: string, init: RequestInit) => {
  if (!client) throw new Error('R2 is not configured')
  return client.fetch(url(key), init)
}

export const putObject = async (key: string, body: Uint8Array, contentType: string) => {
  const response = await send(key, { method: 'PUT', body: body as BodyInit, headers: { 'Content-Type': contentType } })
  if (!response.ok) throw new Error(`R2 upload failed (${response.status})`)
}

/** The object, or null when there's none. */
export const getObject = async (key: string) => {
  const response = await send(key, { method: 'GET' })
  if (response.status === 404) return null
  if (!response.ok) throw new Error(`R2 read failed (${response.status})`)
  return response
}

/** A link anyone can GET the object from for `seconds`, without our keys. */
export const presignGet = async (key: string, seconds: number) => {
  if (!client) throw new Error('R2 is not configured')
  const signed = new URL(url(key))
  signed.searchParams.set('X-Amz-Expires', String(seconds))
  const request = await client.sign(signed.toString(), { method: 'GET', aws: { signQuery: true } })
  return request.url
}

/** A link anyone can PUT the object to for `seconds`, without our keys. */
export const presignPut = async (key: string, seconds: number) => {
  if (!client) throw new Error('R2 is not configured')
  const signed = new URL(url(key))
  signed.searchParams.set('X-Amz-Expires', String(seconds))
  const request = await client.sign(signed.toString(), { method: 'PUT', aws: { signQuery: true } })
  return request.url
}

/** Every key under `prefix`. */
export const listKeys = async (prefix: string) => {
  if (!client) throw new Error('R2 is not configured')
  const keys: string[] = []
  let token: string | undefined
  do {
    const list = new URL(`https://${env.R2_ACCOUNT_ID}.r2.cloudflarestorage.com/${env.R2_BUCKET}`)
    list.searchParams.set('list-type', '2')
    list.searchParams.set('prefix', prefix)
    if (token) list.searchParams.set('continuation-token', token)
    const response = await client.fetch(list.toString())
    if (!response.ok) throw new Error(`R2 list failed (${response.status})`)
    const xml = await response.text()
    for (const match of xml.matchAll(/<Key>([^<]*)<\/Key>/g)) keys.push(unescapeXml(match[1]!))
    token = /<IsTruncated>true<\/IsTruncated>/.test(xml) ? unescapeXml(/<NextContinuationToken>([^<]*)</.exec(xml)?.[1] ?? '') : undefined
  } while (token)
  return keys
}

const unescapeXml = (text: string) =>
  text.replaceAll('&lt;', '<').replaceAll('&gt;', '>').replaceAll('&quot;', '"').replaceAll('&apos;', "'").replaceAll('&amp;', '&')

/** Deletes every object under `prefix`. Nothing to do when R2 isn't configured. */
export const deletePrefix = async (prefix: string) => {
  if (!client) return
  for (const key of await listKeys(prefix)) await deleteObject(key)
}

export const deleteObject = async (key: string) => {
  const response = await send(key, { method: 'DELETE' })
  if (!response.ok && response.status !== 404) throw new Error(`R2 delete failed (${response.status})`)
}
