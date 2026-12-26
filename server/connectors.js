import { createHmac, timingSafeEqual } from 'node:crypto'
import { createServer } from 'node:http'
import { providers } from './providers.js'
export { inspectPageToken, parseTelegram } from './providers.js'

const env = process.env
const version = env.CASE_TRACE_META_VERSION || 'v27.0'
const metaSecret = env.CASE_TRACE_META_SECRET
const verifyToken = env.CASE_TRACE_META_VERIFY
const metaReady = metaSecret && verifyToken && /^v\d+\.\d+$/.test(version)
const telegramToken = env.CASE_TRACE_TELEGRAM_TOKEN

function channel(platform, account, testers, token, enabled) {
  if (!enabled || !token || !/^\d+$/.test(account)) return []
  return [...new Set((testers ?? '').split(',').map(id => id.trim()))]
    .filter(id => /^\d+$/.test(id)).map(counterpart => ({ platform, account, counterpart, token }))
}

const additional = JSON.parse(env.CASE_TRACE_ACCOUNTS || '[]')
export const channels = [
  ...channel('Telegram', telegramToken?.split(':')[0], env.CASE_TRACE_TELEGRAM_USER, telegramToken, /^\d+:[\w-]+$/.test(telegramToken)),
  ...channel('Messenger', env.CASE_TRACE_PAGE_ID, env.CASE_TRACE_MESSENGER_USER, env.CASE_TRACE_PAGE_TOKEN, metaReady),
  ...channel('Instagram', env.CASE_TRACE_INSTAGRAM_ID, env.CASE_TRACE_INSTAGRAM_USER, env.CASE_TRACE_INSTAGRAM_TOKEN, metaReady),
  ...channel('WhatsApp', env.CASE_TRACE_WHATSAPP_ID, env.CASE_TRACE_WHATSAPP_USER, env.CASE_TRACE_WHATSAPP_TOKEN, metaReady && env.CASE_TRACE_WHATSAPP_AUTHORIZED === 'yes'),
  ...channel('X', env.CASE_TRACE_X_ID, env.CASE_TRACE_X_USER, env.CASE_TRACE_X_TOKEN, env.CASE_TRACE_X_AUTHORIZED === 'yes'),
  ...additional.flatMap(({ platform, account, testers, tokenEnv }) => {
    if (!/^CASE_TRACE_[A-Z0-9_]+_TOKEN$/.test(tokenEnv)) throw new Error('Invalid account token variable')
    const token = env[tokenEnv]
    const enabled = platform === 'Telegram' ? /^\d+:[\w-]+$/.test(token) && token.split(':')[0] === account :
      platform === 'Messenger' && metaReady
    return channel(platform, account, testers, token, enabled)
  }),
]
if (new Set(channels.map(item => JSON.stringify([item.platform, item.account, item.counterpart]))).size !== channels.length ||
    channels.some(item => channels.some(other => item.platform === other.platform && item.account === other.account && item.token !== other.token))) {
  throw new Error('Duplicate or conflicting account configuration')
}

export function connectionFor(thread) {
  return channels.find(item => item.platform === thread.platform && item.account === thread.account && item.counterpart === thread.counterpart)
}

export function providerError(platform, error) {
  return platform + ' · ' + (error.provider ? error.message : 'Check connectivity, permissions or response format')
}

export async function checkAccount(channel) {
  const id = await providers[channel.platform].identity(channel)
  if (String(id) !== channel.account) {
    const error = new Error('Authenticated account does not match the configured ID')
    error.provider = true
    throw error
  }
}

export const historyPlatforms = (env.CASE_TRACE_HISTORY || '').split(',').filter(name => Object.hasOwn(providers, name) && providers[name].history)

export async function readHistory(channel) {
  const { platform, account, counterpart } = channel
  if (!historyPlatforms.includes(platform)) throw new Error('History unavailable')
  const records = await providers[platform].history(channel)
  return records.filter(item => [account, counterpart].includes(item.sender) && item.id && Number.isFinite(item.time) &&
    (item.body || item.attachments?.length)).sort((a, b) => a.time - b.time)
}

export async function sendReply(thread, body) {
  const channel = connectionFor(thread)
  if (!channel) throw new Error('Missing authorized connection')
  const last = thread.messages.findLast(message => message.author === 'Counterpart' && !message.historical)
  const age = Date.now() - Date.parse(last?.platformTime)
  if (!(age >= 0 && age < 86400000)) {
    const error = new Error('Reply window expired or no permitted inbound message')
    error.provider = true
    throw error
  }
  const { id, platformTime } = await providers[channel.platform].send(channel, body)
  if (!id) throw new Error('Missing platform receipt')
  return { platformId: String(id), delivery: 'Sent', platformTime }
}

export function parseMeta(payload, configured = channels) {
  const events = []
  for (const channel of configured) {
    const provider = providers[channel.platform]
    if (!provider?.webhook || provider.webhook !== payload.object) continue
    for (const entry of payload.entry ?? []) events.push(...provider.parse(entry, channel))
  }
  return events
}

export function validSignature(bytes, signature, secret) {
  if (!secret || !/^sha256=[\da-f]{64}$/.test(signature)) return false
  return timingSafeEqual(createHmac('sha256', secret).update(bytes).digest(), Buffer.from(signature.slice(7), 'hex'))
}

export function metaServer(receivePayload, status, onVerification) {
  const server = createServer(async (request, response) => {
    const url = new URL(request.url, 'http://localhost')
    if (url.pathname !== '/webhook') return response.writeHead(404).end()
    if (request.method === 'GET') {
      if (url.searchParams.get('hub.mode') !== 'subscribe' || url.searchParams.get('hub.verify_token') !== verifyToken) {
        onVerification?.('Verification rejected. Check the Verify token from this setup session.')
        return response.writeHead(403).end()
      }
      onVerification?.('Webhook challenge accepted. Check the Page subscription for messages.')
      return response.end(url.searchParams.get('hub.challenge') ?? '')
    }
    if (request.method !== 'POST') return response.writeHead(405).end()
    try {
      const chunks = []
      let size = 0
      for await (const chunk of request) {
        size += chunk.length
        if (size > 1024 * 1024) return response.writeHead(413).end()
        chunks.push(chunk)
      }
      const bytes = Buffer.concat(chunks)
      if (!validSignature(bytes, request.headers['x-hub-signature-256'], metaSecret)) {
        onVerification?.('Webhook signature rejected. Check the App Secret and the app that owns the callback.')
        return response.writeHead(403).end()
      }
      receivePayload(JSON.parse(bytes))
      response.end('OK')
    } catch {
      response.writeHead(400).end()
    }
  })
  const meta = channels.filter(item => providers[item.platform].webhook)
  server.on('error', () => meta.forEach(item => status(item, 'Webhook unavailable')))
  const port = Number(env.CASE_TRACE_META_PORT || 4180)
  if (!Number.isInteger(port) || port < 1 || port > 65535) throw new Error('Invalid CASE_TRACE_META_PORT')
  server.listen(port, '127.0.0.1')
  return server
}

export function startConnectors(receive, status, approved) {
  const controllers = []
  const webhook = channels.some(item => providers[item.platform].webhook)
    ? metaServer(payload => {
      for (const event of parseMeta(payload)) receive(event)
    }, status) : null
  const groups = new Map()
  for (const channel of channels) {
    const provider = providers[channel.platform]
    if (!provider.poll) continue
    const key = channel.platform + '/' + provider.pollKey(channel)
    if (!groups.has(key)) groups.set(key, [])
    groups.get(key).push(channel)
  }
  for (const group of groups.values()) {
    const provider = providers[group[0].platform]
    const controller = new AbortController()
    controllers.push(controller)
    let offset = 0
    async function poll() {
      if (controller.signal.aborted) return
      if (group.some(approved)) {
        try {
          const signal = AbortSignal.any([controller.signal, AbortSignal.timeout(25000)])
          offset = await provider.poll(group, offset, signal, receive)
          for (const item of group) status(item, 'Polling · waiting for test messages', true)
        } catch (error) {
          if (!controller.signal.aborted) {
            for (const item of group) status(item, providerError(item.platform, error))
          }
        }
      }
      if (!controller.signal.aborted) setTimeout(poll, provider.interval).unref()
    }
    poll()
  }
  return () => {
    controllers.forEach(controller => controller.abort())
    webhook?.close()
  }
}
