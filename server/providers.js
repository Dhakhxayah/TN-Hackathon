import { createHmac } from 'node:crypto'

const env = process.env
const version = env.CASE_TRACE_META_VERSION || 'v27.0'
const graph = 'https://graph.facebook.com/' + version
const instagram = 'https://graph.instagram.com/' + version
const metaSecret = env.CASE_TRACE_META_SECRET
const telegram = token => 'https://api.telegram.org/bot' + token
const x = 'https://api.x.com/2'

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

async function readXHistory({ token, counterpart }) {
  const url = x + '/dm_conversations/with/' + counterpart + '/dm_events?dm_event.fields=created_at,sender_id,text,event_type,attachments&max_results=20'
  const data = await api(url, token)
  return (data.data ?? []).filter(item => item.event_type === 'MessageCreate').map(item => ({
    id: item.id, sender: item.sender_id, time: Date.parse(item.created_at), body: item.text, attachments: item.attachments?.media_keys,
  }))
}

async function readMessengerHistory({ token, account, counterpart }) {
  const url = graph + '/' + account + '/conversations?platform=messenger&user_id=' + counterpart + '&fields=id,participants'
  const result = await api(url, token)
  const conversation = result.data?.find(item => {
    const ids = item.participants?.data?.map(person => person.id)
    return ids?.length === 2 && ids.includes(account) && ids.includes(counterpart) && /^\d+$/.test(item.id)
  })
  if (!conversation) throw new Error('No authorized conversation')
  const data = await api(graph + '/' + conversation.id + '/messages?fields=id,created_time,from,to,message,attachments&limit=20', token)
  return (data.data ?? []).filter(item => item.to?.data?.length === 1 &&
    item.to.data[0].id === (item.from?.id === account ? counterpart : account)).map(item => ({
    id: item.id, sender: item.from?.id, time: Date.parse(item.created_time), body: item.message,
    attachments: item.attachments?.data?.map(attachment => attachment.id || attachment.mime_type),
  }))
}

function parseWhatsApp(entry, channel) {
  const events = []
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
  return events.filter(Boolean)
}

function parseDirectMessage(entry, channel) {
  if (entry.id !== channel.account) return []
  const events = []
  for (const event of entry.messaging ?? []) {
    if (event.sender?.id !== channel.counterpart || event.recipient?.id !== channel.account || event.message?.is_echo) continue
    for (const id of event.delivery?.mids ?? []) events.push({ channel, receipt: id, status: 'delivered' })
    const attachments = (event.message?.attachments ?? []).map(item => item.payload?.attachment_id || item.type)
    events.push(inbound(channel, event.message?.mid, event.timestamp, event.message?.text, attachments))
  }
  return events.filter(Boolean)
}

export const providers = {
  Telegram: {
    async identity({ token }) {
      return (await api(telegram(token) + '/getMe')).result?.id
    },
    async send({ token, counterpart }, text) {
      const { result } = await api(telegram(token) + '/sendMessage', null, { chat_id: counterpart, text })
      return { id: result?.message_id, platformTime: result?.date && new Date(result.date * 1000).toISOString() }
    },
    pollKey: channel => channel.account,
    interval: 2500,
    async poll(group, offset, signal, receive) {
      const data = await api(telegram(group[0].token) + '/getUpdates', null, { offset, timeout: 15, allowed_updates: ['message'] }, signal)
      for (const update of data.result) {
        const tester = group.find(item => item.counterpart === String(update.message?.from?.id))
        const event = tester && parseTelegram(tester, update)
        if (event) receive(event)
        offset = update.update_id + 1
      }
      return offset
    },
  },
  X: {
    async identity({ token }) {
      return (await api(x + '/users/me', token)).data?.id
    },
    async send({ token, counterpart }, text) {
      const data = await api(x + '/dm_conversations/with/' + counterpart + '/messages', token, { text })
      return { id: data.data?.dm_event_id }
    },
    history: readXHistory,
    pollKey: channel => channel.account + '/' + channel.counterpart,
    interval: 15000,
    async poll([channel], offset, signal, receive) {
      const url = x + '/dm_conversations/with/' + channel.counterpart + '/dm_events?dm_event.fields=created_at,sender_id,text,event_type,attachments'
      const data = await api(url, channel.token, null, signal)
      for (const item of (data.data ?? []).reverse()) {
        if (item.sender_id !== channel.counterpart || item.event_type !== 'MessageCreate') continue
        const event = inbound(channel, item.id, Date.parse(item.created_at), item.text, item.attachments?.media_keys)
        if (event) receive(event)
      }
      return offset
    },
  },
  Messenger: {
    webhook: 'page',
    parse: parseDirectMessage,
    async identity({ token }) {
      return (await api(graph + '/me?fields=id', token)).id
    },
    async send({ account, token, counterpart }, text) {
      const data = await api(graph + '/' + account + '/messages', token, {
        recipient: { id: counterpart }, message: { text }, messaging_type: 'RESPONSE',
      })
      return { id: data.message_id }
    },
    history: readMessengerHistory,
  },
  Instagram: {
    webhook: 'instagram',
    parse: parseDirectMessage,
    async identity({ account, token }) {
      return (await api(instagram + '/' + account + '?fields=id', token)).id
    },
    async send({ account, token, counterpart }, text) {
      const data = await api(instagram + '/' + account + '/messages', token, {
        recipient: { id: counterpart }, message: { text },
      })
      return { id: data.message_id }
    },
  },
  WhatsApp: {
    webhook: 'whatsapp_business_account',
    parse: parseWhatsApp,
    async identity({ account, token }) {
      return (await api(graph + '/' + account + '?fields=id', token)).id
    },
    async send({ account, token, counterpart }, text) {
      const data = await api(graph + '/' + account + '/messages', token, {
        messaging_product: 'whatsapp', to: counterpart, type: 'text', text: { body: text },
      })
      return { id: data.messages?.[0]?.id }
    },
  },
}
