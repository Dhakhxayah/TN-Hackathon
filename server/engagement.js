import { connectionFor, sendReply, startConnectors, channels, providerError } from './connectors.js'
import { model, generateQuestion, validQuestion } from './ollama.js'
import { visitShop } from './shops.js'
import { reducer } from '../src/store.ts'
import { nextFocus } from '../src/profile.ts'
import { sensitive } from '../src/extraction.ts'
import { isLocalChannel, leadKey, uid, timestamp } from '../src/model.ts'

export function createEngagement({ current, commit, validSnapshot, broadcast, seal, scopeAvailable }) {
  const status = Object.fromEntries(['Telegram', 'Messenger', 'Instagram', 'WhatsApp', 'X'].map(platform =>
    [platform, { status: 'Restricted', detail: 'Unavailable · configuration required' }]))
  const accountConnections = {}
  resetStatus()
  const pending = new Map()
  let closed = false

  function setStatus(target, detail, polling = false, connected = false) {
    const platform = target.platform
    const previous = platform === 'E-commerce' ? status[platform] : accountConnections[leadKey(target)]
    if (closed || (polling && previous?.status === 'Connected')) return
    if (!connected && previous?.detail === detail) return
    const restricted = /Permission denied|missing permissions|Rate limited/i.test(detail)
    const result = { status: connected || polling ? 'Connected' : restricted ? 'Restricted' : 'Error', detail, checkedAt: timestamp() }
    status[platform] = result
    if (platform !== 'E-commerce') accountConnections[leadKey(target)] = result
    const state = current()
    if (state && /(?:HTTP |unavailable|Check connectivity)/.test(detail) && validSnapshot()) {
      const event = { id: uid(), at: timestamp(), actor: platform, kind: 'Alert', caseId: state.cases[0].id,
        label: 'Connector error', detail }
      commit({ ...state, events: [event, ...state.events] })
      return
    }
    broadcast()
  }

  function permitted(thread, sessionCheck = () => true) {
    const state = current()
    const file = state?.cases[0]
    return !closed && sessionCheck() && state?.caseAccess && state.threads.includes(thread) &&
      file.approval === 'Approved' && Date.now() < Date.parse(file.approvedAt) + file.maxHours * 3600000 &&
      thread.messages.length < file.maxMessages && ['Active', 'Manual'].includes(thread.status) &&
      !state.paused && scopeAvailable(file) && validSnapshot()
  }

  function pause(thread, detail) {
    if (permitted(thread)) commit(reducer(current(), { type: 'alert', threadId: thread.id, detail, role: 'Investigator' }))
  }

  async function deliver(thread, action, origin, sessionCheck, followUp = false) {
    const body = (action.message ?? thread.draft)?.trim()
    if (!permitted(thread, sessionCheck) || pending.has(thread.id) || !body) return false
    if (thread.platform === 'E-commerce' && (thread.messages.length + 2 > current().cases[0].maxMessages ||
        !thread.messages.some(item => item.author === 'Counterpart' && item.page))) return false
    const external = !isLocalChannel(thread.platform)
    if (external && !validQuestion(body, thread)) return false
    const next = reducer(current(), { ...action, receipt: external ? { delivery: 'Sent' } : undefined })
    if (next === current()) return false
    if (!external) {
      commit(next)
      return true
    }
    pending.set(thread.id, [])
    let receipt
    let answer
    try {
      if (thread.platform === 'E-commerce') {
        const changed = thread.account === 'Local browser' && thread.messages.some(item => item.author !== 'Counterpart')
        answer = await visitShop(origin, thread.counterpart, body, () => permitted(thread, sessionCheck), changed)
        receipt = { delivery: 'Delivered', page: answer.page, interaction: answer.interaction }
      } else {
        receipt = await sendReply(thread, body)
      }
    } catch (error) {
      receipt = { delivery: 'Failed', error: providerError(thread.platform, error) }
    }
    const queued = pending.get(thread.id)
    pending.delete(thread.id)
    const state = current()
    const latest = state.threads.find(item => item.id === thread.id)
    if (!latest || !validSnapshot()) return false
    // A pause during network delivery must remain effective, even if the platform accepted the message.
    const updated = next.threads.find(item => item.id === thread.id)
    const sent = { ...updated.messages.at(-1), ...receipt }
    const failure = receipt.delivery === 'Failed'
    const detail = failure ? receipt.error : thread.counterpart
    const merged = {
      ...latest, messages: [...latest.messages, sent], draft: undefined, draftSource: undefined,
      ...(failure && { status: latest.status === 'Completed' ? 'Completed' : 'Paused', flags: [...latest.flags, detail] }),
    }
    const event = { ...next.events[0], sources: [sent.id], detail }
    if (failure) Object.assign(event, { kind: 'Alert', label: 'Delivery failed' })
    commit({ ...state, threads: state.threads.map(item => item === latest ? merged : item), events: [event, ...state.events] })
    setStatus(thread, failure ? detail : 'Test exchange recorded', false, !failure)
    if (answer && permitted(merged, sessionCheck)) {
      receive(merged, { body: answer.body, requestId: uid(), sellerReply: true, metadata: { page: answer.page, interaction: answer.interaction } }, origin, sessionCheck, followUp)
    }
    for (const event of queued) receive(current().threads.find(item => item.id === thread.id), event)
    return !failure
  }

  async function respond(thread, origin, sessionCheck, followUp) {
    if (!permitted(thread, sessionCheck) || thread.status !== 'Active') return
    if (thread.platform === 'E-commerce' && thread.messages.length + 2 > current().cases[0].maxMessages) {
      return pause(thread, 'Insufficient message budget for a shop exchange.')
    }
    if (!model) return pause(thread, 'Set CASE_TRACE_OLLAMA_MODEL to enable automated replies.')
    const focus = nextFocus(current(), thread)
    const question = await generateQuestion(thread, current().cases[0].objective, focus).catch(() => null)
    if (!permitted(thread, sessionCheck) || thread.status !== 'Active') return
    if (!question) return pause(thread, 'Local model unavailable or reply failed validation. Review before resuming.')
    const state = current()
    const plan = { id: uid(), at: timestamp(), actor: 'Ollama', kind: 'Agent', caseId: thread.caseId, threadId: thread.id,
      label: 'Follow-up focus', detail: focus.topic + ' · ' + focus.instruction, sources: focus.sources }
    commit({ ...state, events: [plan, ...state.events] })
    if (thread.mode === 'Suggest') {
      const next = reducer(current(), { type: 'draft', role: 'Investigator', threadId: thread.id, text: question })
      commit({ ...next, threads: next.threads.map(item => item.id === thread.id ? { ...item, draftSource: 'Ollama' } : item) })
      return
    }
    await deliver(thread, { type: 'send', role: 'Investigator', threadId: thread.id, message: question, generated: true }, origin, sessionCheck, followUp)
  }

  function receive(thread, event, origin, sessionCheck, final = false) {
    if (!thread || !permitted(thread, sessionCheck)) return false
    if (event.metadata?.platformTime && Date.parse(event.metadata.platformTime) < Date.parse(current().cases[0].approvedAt)) return false
    if (typeof event.body !== 'string' || !event.body.trim()) return false
    if (pending.has(thread.id)) {
      if (isLocalChannel(thread.platform) || thread.platform === 'E-commerce') return false
      const queue = pending.get(thread.id)
      if (queue.length >= current().cases[0].maxMessages - thread.messages.length - 1) return false
      if (!queue.some(item => item.requestId === event.requestId)) queue.push(event)
      return true
    }
    const connected = !isLocalChannel(thread.platform)
    const defer = connected || Boolean(model && thread.mode === 'Autonomous')
    const next = reducer(current(), {
      type: 'receive', role: 'Investigator', threadId: thread.id, connected, defer,
      body: event.body, requestId: event.requestId, metadata: event.metadata,
    })
    if (next === current()) return false
    if (sensitive.test(event.body)) {
      const updated = next.threads.find(item => item.id === thread.id)
      const message = updated.messages.at(-1)
      message.sealedHash = seal(message.id, event.body)
    }
    commit(next)
    const updated = next.threads.find(item => item.id === thread.id)
    if (connected && thread.platform !== 'E-commerce') setStatus(thread, 'Test message received', false, true)
    if (event.metadata?.attachmentIds?.length) {
      pause(updated, 'Attachment reference recorded. Review the original on the platform.')
    } else if (defer && !final) {
      // One automatic follow-up per shop visit keeps an unattended seller loop bounded.
      respond(updated, origin, sessionCheck, event.sellerReply).catch(() => pause(updated, 'Reply processing failed. Review the conversation.'))
    }
    return true
  }

  async function shop(thread, origin, sessionCheck) {
    if (!permitted(thread, sessionCheck) || thread.platform !== 'E-commerce' || thread.status !== 'Active' ||
        thread.draft || pending.has(thread.id)) return false
    pending.set(thread.id, [])
    let listing
    try {
      listing = await visitShop(origin, thread.counterpart)
    } catch {
      pause(thread, 'Shop unavailable or unsupported interface. Check Chrome, authentication and CAPTCHA.')
      setStatus(thread, 'Shop unavailable · check browser and access requirements')
      return false
    } finally {
      pending.delete(thread.id)
    }
    if (!permitted(thread, sessionCheck)) return false
    setStatus(thread, 'Listing and contact interface opened', false, true)
    return receive(thread, {
      body: listing.body, requestId: uid(), metadata: { page: listing.page, interaction: listing.interaction },
    }, origin, sessionCheck)
  }

  const stop = startConnectors(event => {
    const thread = current()?.threads.find(item => connectionFor(item) === event.channel)
    if (!thread) return
    if (!event.receipt) return receive(thread, event)
    const message = thread.messages.find(item => item.author !== 'Counterpart' && item.platformId === event.receipt)
    const state = current()
    if (!message || !validSnapshot() || state.deliveryUpdates?.[message.id]?.status === event.status ||
        state.deliveryUpdates?.[message.id]?.status === 'read') return
    const at = timestamp()
    const update = { id: uid(), at, actor: thread.platform, kind: event.status === 'failed' ? 'Alert' : 'Evidence',
      caseId: thread.caseId, threadId: thread.id, label: 'Provider delivery update', detail: event.status, sources: [message.id] }
    commit({ ...state, events: [update, ...state.events], deliveryUpdates: {
      ...state.deliveryUpdates, [message.id]: { status: event.status, at },
    } })
  }, setStatus, channel => current()?.threads.some(thread => connectionFor(thread) === channel && permitted(thread)))
  function resetStatus() {
    for (const channel of channels) {
      const initial = { status: 'Pending Approval', detail: 'Configured · awaiting connection check' }
      status[channel.platform] = initial
      accountConnections[leadKey(channel)] = initial
    }
    status['E-commerce'] = { status: 'Pending Approval', detail: 'Local test shops · Chrome required' }
  }
  return { receive, deliver, shop, pending, status, accountConnections, setStatus, permitted, resetStatus, close: () => { closed = true; stop() } }
}
