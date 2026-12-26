import { createHmac, timingSafeEqual } from 'node:crypto'
import { createServer } from 'node:http'

const env = process.env
const version = env.CASE_TRACE_META_VERSION || 'v27.0'
const graph = 'https://graph.facebook.com/' + version
const instagram = 'https://graph.instagram.com/' + version
const metaSecret = env.CASE_TRACE_META_SECRET
const verifyToken = env.CASE_TRACE_META_VERIFY
const metaReady = metaSecret && verifyToken && /^v\d+\.\d+$/.test(version)
const telegramToken = env.CASE_TRACE_TELEGRAM_TOKEN
const telegram = token => 'https://api.telegram.org/bot' + token
const x = 'https://api.x.com/2'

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

async function api(url, token, body, signal) {
  if (token && metaSecret && url.startsWith(graph + '/')) {
    const proof = createHmac('sha256', metaSecret).update(token).digest('hex')
    if (body) body = { ...body, appsecret_proof: proof }
    else url += (url.includes('?') ? '&' : '?') + 'appsecret_proof=' + proof
  }
  const response = await fetch(url, {
    method: body ? 'POST' : 'GET',
    headers: { 'Content-Type': 'application/json', ...(token && { Authorization: 'Bearer ' + token }) },
    body: body && JSON.stringify(body), redirect: 'error', signal: signal ?? AbortSignal.timeout(12000),
  })
  const data = await response.json().catch(() => null)
  if (!response.ok || !data || data.error || data.ok === false || data.errors?.length) {
    const code = data?.error?.code ?? data?.error_code
    const subcode = data?.error?.error_subcode
    const reason = code === 100 && /appsecret_proof|app secret proof/i.test(data?.error?.message) ? 'App Secret proof rejected' :
      code === 100 && /access token/i.test(data?.error?.message) ? 'Access token rejected' :
      code === 100 && subcode === 33 ? 'Page object unavailable or missing permissions' :
      code === 100 && /permission|pages_show_list|pages_messaging/i.test(data?.error?.message) ? 'Permission denied' :
      code === 100 && /unsupported version|version.*deprecated/i.test(data?.error?.message) ? 'Unsupported Graph API version' :
      code === 100 ? 'Invalid request parameter' :
      code === 190 || response.status === 401 ? 'Authentication failed' :
      response.status === 403 || code === 10 || code === 200 ? 'Permission denied' :
      response.status === 429 ? 'Rate limited' : response.status === 409 ? 'Conflicting poller or webhook' : 'API request failed'
    const permissions = ['pages_messaging', 'pages_manage_metadata', 'pages_show_list', 'pages_read_engagement']
      .filter(name => data?.error?.message?.includes(name))
    const error = new Error(reason + ' · HTTP ' + response.status +
      (Number.isInteger(code) ? ' · code ' + code : '') +
      (Number.isInteger(subcode) ? ' · subcode ' + subcode : '') +
      (permissions.length ? ' · Meta mentioned ' + permissions.join(', ') : ''))
    error.provider = true
    throw error
  }
  return data
}

export function providerError(platform, error) {
  return platform + ' · ' + (error.provider ? error.message : 'Check connectivity, permissions or response format')
}

export async function inspectPageToken(appId, token, account) {
  const url = graph + '/debug_token?input_token=' + encodeURIComponent(token)
  const result = await api(url, appId + '|' + metaSecret)
  const info = result.data
  if (!info?.is_valid) return 'Meta reports an invalid or expired token.'
  if (info.app_id !== appId) return 'The token belongs to a different Meta app.'
  if (info.type !== 'PAGE') return 'Select a Page access token, not a personal or app token.'
  if (info.profile_id && info.profile_id !== account) return 'The token belongs to a different Facebook Page.'
  const required = ['pages_messaging', 'pages_manage_metadata']
  const missing = required.filter(name => !info.scopes?.includes(name))
  if (missing.length) return 'Missing permissions: ' + missing.join(', ')
  const restricted = info.granular_scopes?.some(scope => required.includes(scope.scope) &&
    scope.target_ids?.length && !scope.target_ids.includes(account))
  if (restricted) return 'The selected Page is outside the permissions granted to this app.'
  return 'Valid Page token with messaging and webhook permissions. Check the permissions Meta listed for the Page identity request.'
}

export async function checkAccount(channel) {
  const { platform, account, token } = channel
  let id
  if (platform === 'Telegram') {
    id = (await api(telegram(token) + '/getMe')).result?.id
  } else if (platform === 'X') {
    id = (await api(x + '/users/me', token)).data?.id
  } else {
    const base = platform === 'Instagram' ? instagram : graph
    const target = platform === 'Messenger' ? 'me' : account
    id = (await api(base + '/' + target + '?fields=id', token)).id
  }
  if (String(id) !== account) {
    const error = new Error('Authenticated account does not match the configured ID')
    error.provider = true
    throw error
  }
}

export const historyPlatforms = (env.CASE_TRACE_HISTORY || '').split(',').filter(name => ['X', 'Messenger'].includes(name))

export async function readHistory(channel) {
  const { platform, account, counterpart, token } = channel
  if (!historyPlatforms.includes(platform)) throw new Error('History unavailable')
  let records
  if (platform === 'X') {
    const url = x + '/dm_conversations/with/' + counterpart + '/dm_events?dm_event.fields=created_at,sender_id,text,event_type,attachments&max_results=20'
    const data = await api(url, token)
    records = (data.data ?? []).filter(item => item.event_type === 'MessageCreate').map(item => ({
      id: item.id, sender: item.sender_id, time: Date.parse(item.created_at), body: item.text, attachments: item.attachments?.media_keys,
    }))
  } else {
    const url = graph + '/' + account + '/conversations?platform=messenger&user_id=' + counterpart + '&fields=id,participants'
    const result = await api(url, token)
    const conversation = result.data?.find(item => {
      const ids = item.participants?.data?.map(person => person.id)
      return ids?.length === 2 && ids.includes(account) && ids.includes(counterpart) && /^\d+$/.test(item.id)
    })
    if (!conversation) throw new Error('No authorized conversation')
    const data = await api(graph + '/' + conversation.id + '/messages?fields=id,created_time,from,to,message,attachments&limit=20', token)
    records = (data.data ?? []).filter(item => item.to?.data?.length === 1 &&
      item.to.data[0].id === (item.from?.id === account ? counterpart : account)).map(item => ({
      id: item.id, sender: item.from?.id, time: Date.parse(item.created_time), body: item.message,
      attachments: item.attachments?.data?.map(attachment => attachment.id || attachment.mime_type),
    }))
  }
  return records.filter(item => [account, counterpart].includes(item.sender) && item.id && Number.isFinite(item.time) &&
    (item.body || item.attachments?.length)).sort((a, b) => a.time - b.time)
}

export async function sendReply(thread, body) {
  const channel = connectionFor(thread)
  if (!channel) throw new Error('Missing authorized connection')
  const { platform, account, counterpart, token } = channel
  const last = thread.messages.findLast(message => message.author === 'Counterpart' && !message.historical)
  const age = Date.now() - Date.parse(last?.platformTime)
  if (!(age >= 0 && age < 86400000)) {
    const error = new Error('Reply window expired or no permitted inbound message')
    error.provider = true
    throw error
  }
  let id
  let platformTime
  if (platform === 'Telegram') {
    const data = await api(telegram(token) + '/sendMessage', null, { chat_id: counterpart, text: body })
    id = data.result?.message_id
    if (data.result?.date) platformTime = new Date(data.result.date * 1000).toISOString()
  } else if (platform === 'X') {
    const data = await api(x + '/dm_conversations/with/' + counterpart + '/messages', token, { text: body })
    id = data.data?.dm_event_id
  } else if (platform === 'WhatsApp') {
    const data = await api(graph + '/' + account + '/messages', token, {
      messaging_product: 'whatsapp', to: counterpart, type: 'text', text: { body },
    })
    id = data.messages?.[0]?.id
  } else {
    const base = platform === 'Instagram' ? instagram : graph
    const data = await api(base + '/' + account + '/messages', token, {
      recipient: { id: counterpart }, message: { text: body },
      ...(platform === 'Messenger' && { messaging_type: 'RESPONSE' }),
    })
    id = data.message_id
  }
  if (!id) throw new Error('Missing platform receipt')
  return { platformId: String(id), delivery: 'Sent', platformTime }
}

function inbound(channel, id, time, body, attachmentIds = []) {
  if (!id || !Number.isFinite(time) || time > Date.now() + 30000 || Date.now() - time >= 86400000) return
  if (typeof body !== 'string' && !attachmentIds.length) return
  return {
    channel, body: body || '[Unsupported attachment]', requestId: channel.platform + ':' + id,
    metadata: { platformId: String(id), platformTime: new Date(time).toISOString(), attachmentIds },
  }
}

export function parseTelegram(channel, update) {
  const message = update.message
  if (message?.chat?.type !== 'private' || String(message.from?.id) !== channel.counterpart ||
      String(message.chat.id) !== channel.counterpart || message.from.is_bot) return
  const attachment = message.document || message.photo?.at(-1) || message.video || message.voice || message.audio || message.animation || message.sticker || message.video_note
  return inbound(channel, message.message_id, message.date * 1000, message.text || message.caption,
    attachment ? [attachment.file_id] : [])
}

export function parseMeta(payload, configured = channels) {
  const platform = { page: 'Messenger', instagram: 'Instagram', whatsapp_business_account: 'WhatsApp' }[payload.object]
  const events = []
  for (const entry of payload.entry ?? []) {
    for (const channel of configured.filter(item => item.platform === platform)) {
      if (platform === 'WhatsApp') {
        for (const change of entry.changes ?? []) {
          if (change.value?.metadata?.phone_number_id !== channel.account) continue
          for (const receipt of change.value.statuses ?? []) {
            if (receipt.recipient_id === channel.counterpart && ['delivered', 'read', 'failed'].includes(receipt.status)) {
              events.push({ channel, receipt: receipt.id, status: receipt.status })
            }
          }
          for (const message of change.value.messages ?? []) {
            if (message.from !== channel.counterpart) continue
            const attachment = message[message.type]?.id
            events.push(inbound(channel, message.id, Number(message.timestamp) * 1000, message.text?.body,
              attachment ? [attachment] : []))
          }
        }
      } else if (entry.id === channel.account) {
        for (const event of entry.messaging ?? []) {
          if (event.sender?.id !== channel.counterpart || event.recipient?.id !== channel.account || event.message?.is_echo) continue
          for (const id of event.delivery?.mids ?? []) events.push({ channel, receipt: id, status: 'delivered' })
          const attachments = (event.message?.attachments ?? []).map(item => item.payload?.attachment_id || item.type)
          events.push(inbound(channel, event.message?.mid, event.timestamp, event.message?.text, attachments))
        }
      }
    }
  }
  return events.filter(Boolean)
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
  const meta = channels.filter(item => ['Messenger', 'Instagram', 'WhatsApp'].includes(item.platform))
  server.on('error', () => meta.forEach(item => status(item.platform, 'Webhook unavailable')))
  const port = Number(env.CASE_TRACE_META_PORT || 4180)
  if (!Number.isInteger(port) || port < 1 || port > 65535) throw new Error('Invalid CASE_TRACE_META_PORT')
  server.listen(port, '127.0.0.1')
  return server
}

export function startConnectors(receive, status, approved) {
  const controllers = []
  const webhook = channels.some(item => ['Messenger', 'Instagram', 'WhatsApp'].includes(item.platform))
    ? metaServer(payload => {
      for (const event of parseMeta(payload)) receive(event)
    }, status) : null
  const pollers = channels.filter(item => item.platform === 'X' || item.platform === 'Telegram')
  const botAccounts = new Set()
  for (const channel of pollers) {
    const telegramUsers = channels.filter(item => item.platform === 'Telegram' && item.account === channel.account)
    if (channel.platform === 'Telegram' && botAccounts.has(channel.account)) continue
    if (channel.platform === 'Telegram') botAccounts.add(channel.account)
    const controller = new AbortController()
    controllers.push(controller)
    let offset = 0
    async function poll() {
      if (controller.signal.aborted) return
      if (channel.platform === 'Telegram' ? telegramUsers.some(approved) : approved(channel)) {
        try {
          const signal = AbortSignal.any([controller.signal, AbortSignal.timeout(25000)])
          if (channel.platform === 'Telegram') {
            const data = await api(telegram(channel.token) + '/getUpdates', null, { offset, timeout: 15, allowed_updates: ['message'] }, signal)
            for (const update of data.result) {
              const tester = telegramUsers.find(item => item.counterpart === String(update.message?.from?.id))
              const event = tester && parseTelegram(tester, update)
              if (event) receive(event)
              offset = update.update_id + 1
            }
          } else {
            const url = x + '/dm_conversations/with/' + channel.counterpart + '/dm_events?dm_event.fields=created_at,sender_id,text,event_type,attachments'
            const data = await api(url, channel.token, null, signal)
            for (const item of (data.data ?? []).reverse()) {
              if (item.sender_id !== channel.counterpart || item.event_type !== 'MessageCreate') continue
              const event = inbound(channel, item.id, Date.parse(item.created_at), item.text, item.attachments?.media_keys)
              if (event) receive(event)
            }
          }
          status(channel.platform, 'Polling · waiting for test messages', true)
        } catch (error) {
          if (!controller.signal.aborted) status(channel.platform, providerError(channel.platform, error))
        }
      }
      if (!controller.signal.aborted) setTimeout(poll, channel.platform === 'X' ? 15000 : 2500).unref()
    }
    poll()
  }
  return () => {
    controllers.forEach(controller => controller.abort())
    webhook?.close()
  }
}
