import { createSessions } from './auth.js'
import { createVault } from './vault.js'
import { createRecords, appendEvidence, verifyEvidence } from './records.js'
import { channels, checkAccount, connectionFor, historyPlatforms, providerError, readHistory } from './connectors.js'
import { createEngagement } from './engagement.js'
import { shopLeads, serveShop } from './shops.js'
import { model, generateQuestion, analyzeMessage } from './ollama.js'
import { generateExport } from '../src/evidence.ts'
import { homedir } from 'node:os'
import { join } from 'node:path'
import { blankCase, categories, initialLead, isLocalChannel, leadKey, platforms, simulatedMessenger, testChannel, timestamp, uid } from '../src/model.ts'
import { nextFocus } from '../src/profile.ts'
import { extractIndicators, sensitive } from '../src/extraction.ts'
import { reducer, suggestAssociations } from '../src/store.ts'

const directory = process.env.CASE_TRACE_DEMO_DIR || join(homedir(), '.case-trace', 'live-demo')

function availableLeads() {
  return [...['Demo Desk A', 'Demo Desk B'].map(counterpart => ({
    ...initialLead(), platform: testChannel, counterpart, account: 'Local Test Sender',
  })), {
    ...initialLead(), platform: simulatedMessenger, counterpart: 'Demo Seller', account: 'Local Test Sender',
  }, ...channels.map(({ platform, account, counterpart }) => ({
    ...initialLead(), platform, account, counterpart,
  })), ...shopLeads().map(lead => ({ ...initialLead(), ...lead }))]
}

function scopeAvailable(file) {
  const choices = availableLeads()
  return file.leads.every(lead => choices.some(item => leadKey(item) === leadKey(lead) &&
    item.website === lead.website && item.notes === lead.notes))
}

function newCase() {
  const caseFile = {
    ...blankCase(),
    liveDemo: true,
    scopeRevision: uid(),
    ref: 'LIVE-' + uid().slice(0, 8).toUpperCase(),
    objective: 'Review fictional offers, public listings and voluntarily shared identifiers in approved test conversations.',
    background: 'A fictional investment offer appeared under two different account names.',
    leads: availableLeads().filter(lead => !lead.website.startsWith('https:') &&
      (lead.platform !== simulatedMessenger || !channels.some(channel => channel.platform === 'Messenger'))),
  }
  const empty = {
    cases: [], threads: [], associations: [], events: [], exports: [],
    paused: false, allowDownloads: true, caseAccess: true, evidenceChain: [], fraudReviews: {},
  }
  return reducer(empty, { type: 'create', caseFile, role: 'Investigator' })
}

function validatedScope(input, state) {
  if (!input || !Array.isArray(input.leads) || !input.leads.length || !categories.includes(input.category)) return
  const { complaintRef, date, category, background, references, objective, maxHours, maxMessages } = input
  if (![complaintRef, date, background, references, objective].every(value => typeof value === 'string' && value.length <= 1000 && !sensitive.test(value)) ||
      !objective.trim() || !/^\d{4}-\d{2}-\d{2}$/.test(date) || !Number.isFinite(Date.parse(date)) ||
      !Number.isInteger(maxHours) || maxHours < 1 || maxHours > 24 ||
      !Number.isInteger(maxMessages) || maxMessages < 2 || maxMessages > 100) return
  const choices = availableLeads()
  const leads = input.leads.map(key => choices.find(lead => leadKey(lead) === key))
  if (leads.some(lead => !lead) || new Set(leads).size !== leads.length ||
      state.threads.some(thread => thread.status === 'Completed' && input.leads.includes(leadKey(thread)))) return
  return { complaintRef: complaintRef.trim(), date, category, background, references, objective: objective.trim(), maxHours, maxMessages, leads }
}

function validAction(action) {
  const text = value => typeof value === 'string' && value.trim().length > 0 && value.length <= 1000
  const optional = value => value === undefined || value === '' || text(value)
  const review = ['Pending', 'Accepted', 'Rejected'].includes(action.review)
  switch (action.type) {
    case 'shop': return text(action.threadId)
    case 'receive': return text(action.body) && text(action.requestId)
    case 'approval': return ['Approved', 'Rejected'].includes(action.decision) &&
      ['Suggest', 'Autonomous'].includes(action.mode) && optional(action.reason)
    case 'control': return ['Pause', 'Resume', 'Take over', 'Hand back', 'Stop & close', 'Escalate'].includes(action.control) && optional(action.reason)
    case 'mode': return ['Suggest', 'Autonomous'].includes(action.mode)
    case 'send': return optional(action.message) && !action.automatic
    case 'draft': return optional(action.text)
    case 'annotate': return text(action.text)
    case 'indicator': return review && optional(action.note) && (action.value === undefined || (text(action.value) && action.value.length <= 256))
    case 'scope': return true
    case 'fraud': return review
    case 'profile-review': return review && text(action.fieldId)
    case 'follow-up': return text(action.question)
    case 'association': return ['Approved', 'Rejected', 'Needs evidence'].includes(action.decision) && text(action.reason)
    case 'set-downloads':
    case 'set-case-access': return typeof action.allowed === 'boolean'
    case 'new-case': return true
    default: return false
  }
}

async function readBody(request) {
  let body = ''
  request.setEncoding('utf8')
  for await (const chunk of request) {
    body += chunk
    if (body.length > (request.url === '/prior-record' ? 512 * 1024 : 16384)) throw new Error('Request too large')
  }
  return JSON.parse(body)
}

export function createLiveDemo() {
  const records = createRecords(directory, newCase)
  const vault = createVault(directory)
  const clients = new Map()
  const sessions = createSessions(directory, session => {
    for (const [client, owner] of clients) {
      if (owner === session) client.end()
    }
  })
  let state
  const engagement = createEngagement({ current: () => state, commit, validSnapshot, broadcast, seal: vault.seal,
    scopeAvailable })

  function sendSnapshot(client, session) {
    let data
    if (session.role === 'Administrator') {
      data = {
        caseId: state.cases[0].id, ref: state.cases[0].ref,
        allowDownloads: state.allowDownloads, caseAccess: state.caseAccess,
        events: state.events.filter(item => item.actor === 'Administrator'),
      }
    } else {
      data = state.caseAccess ? { ...state, historyPlatforms, availableLeads: availableLeads(), ollamaModel: model,
        connectors: engagement.status, accountConnections: engagement.accountConnections } : { denied: true }
    }
    client.write('data: ' + JSON.stringify(data) + '\n\n')
  }

  function commit(next) {
    const saved = appendEvidence(next)
    if (next.priorRecords !== state.priorRecords || next.threads.some(thread => thread.indicators !== state.threads.find(item => item.id === thread.id)?.indicators)) {
      saved.archiveMatches = records.matches(saved)
    }
    records.save(saved)
    state = saved
    broadcast()
  }

  function broadcast() {
    for (const [client, session] of clients) sendSnapshot(client, session)
  }

  function validSnapshot() {
    const disk = records.read()
    return verifyEvidence(disk) && JSON.stringify(disk) === JSON.stringify(state)
  }

  async function handle(request, response) {
    response.setHeader('Cache-Control', 'no-store')
    const respond = (status, error, data = {}) => {
      response.writeHead(status, { 'Content-Type': 'application/json' })
      response.end(JSON.stringify({ error, ...data }))
    }
    const host = request.headers.host
    if (!/^(localhost|127\.0\.0\.1)(:\d+)?$/.test(host) ||
        (request.headers.origin && request.headers.origin !== 'http://' + host) ||
        request.headers['sec-fetch-site'] === 'cross-site') {
      return respond(403, 'Use the demo on this computer.')
    }
    try {
      if (request.url.startsWith('/shop/')) {
        request.url = request.url.slice('/shop'.length)
        return serveShop(request, response)
      }
      const session = sessions.get(request)
      if (request.method === 'GET' && request.url === '/session') {
        return respond(200, undefined, { role: session?.role, setup: sessions.needsSetup() })
      }
      if (request.method === 'GET' && request.url === '/events') {
        if (!session) return respond(401, 'Sign in to view the demo.')
        state ??= records.load()
        response.writeHead(200, { 'Content-Type': 'text/event-stream', 'X-Accel-Buffering': 'no' })
        clients.set(response, session)
        response.on('close', () => clients.delete(response))
        return sendSnapshot(response, session)
      }
      if (request.method !== 'POST') return respond(404, 'Unknown endpoint.')
      if (request.headers['content-type'] !== 'application/json') return respond(415, 'Expected JSON.')
      const input = await readBody(request).catch(() => null)
      if (!input || typeof input !== 'object') return respond(400, 'Expected a JSON object.')
      if (request.url === '/setup') {
        if (!sessions.needsSetup()) return respond(409, 'Accounts already exist. Sign in instead.')
        state ??= records.load()
        if (!sessions.setup(input)) return respond(400, 'Use two different passwords of 10–128 characters.')
        sessions.signIn(request, response, 'Investigator')
        return respond(200)
      }
      if (request.url === '/login') {
        if (!sessions.authenticate(input)) return respond(401, 'Check the role and password.')
        sessions.signIn(request, response, input.role)
        return respond(200)
      }
      if (request.url === '/logout') {
        sessions.signOut(request, response)
        return respond(200)
      }
      if (!session || sessions.get(request) !== session) return respond(401, 'Sign in again.')
      state ??= records.load()
      const caseFile = state.cases[0]
      const admin = session.role === 'Administrator'
      if (!admin && !state.caseAccess) return respond(403, 'The administrator has revoked case access.')
      if (input.caseId !== caseFile.id) return respond(409, 'The demo case changed. Check the current case.')
      if (admin && request.url !== '/actions') return respond(403, 'Investigator access required.')
      if (request.url === '/verify') {
        const valid = validSnapshot() && verifyEvidence(state, input.simulate === true)
        return respond(200, undefined, { valid })
      }
      if (!validSnapshot()) return respond(409, 'The stored evidence failed verification. Changes and exports are blocked.')

      if (request.url === '/confirm-receipt') {
        const thread = state.threads.find(item => item.id === input.threadId)
        const sent = thread?.messages.find(item => item.id === input.messageId)
        if (!thread || !connectionFor(thread) || sent?.author !== 'Ollama' || sent.delivery !== 'Sent' || !sent.platformId) {
          return respond(409, 'Select a recorded AI reply with a provider receipt.')
        }
        const inbound = thread.messages.slice(0, thread.messages.indexOf(sent)).findLast(item =>
          item.author === 'Counterpart' && item.platformId && !item.historical)
        if (!inbound || state.events.some(item => item.label === 'Tester receipt confirmed' && item.sources?.includes(sent.id))) {
          return respond(409, 'Check the incoming message and existing confirmations.')
        }
        if (typeof input.reference !== 'string' || !input.reference.trim() || input.reference.length > 300 || sensitive.test(input.reference)) {
          return respond(400, 'Enter a reference to the tester’s confirmation or screenshot.')
        }
        const event = { id: uid(), at: timestamp(), actor: session.role, kind: 'Evidence', caseId: caseFile.id,
          threadId: thread.id, sources: [inbound.id, sent.id], label: 'Tester receipt confirmed',
          detail: [thread.platform, thread.account, thread.counterpart, input.reference.trim()].join(' · ') }
        commit({ ...state, events: [event, ...state.events] })
        return respond(200)
      }

      if (request.url === '/connection' || request.url === '/history') {
        const thread = state.threads.find(item => item.id === input.threadId)
        const channel = thread && connectionFor(thread)
        if (!channel || thread.status === 'Out of scope') return respond(409, 'Select a configured account in this scope.')
        const history = request.url === '/history'
        if (history && (!historyPlatforms.includes(thread.platform) || !engagement.permitted(thread) ||
            thread.status !== 'Manual' || engagement.pending.has(thread.id))) {
          return respond(409, 'History requires an approved conversation in manual mode and provider permission.')
        }
        let entries
        try {
          if (history) entries = await readHistory(channel)
          else await checkAccount(channel)
        } catch (error) {
          const detail = providerError(thread.platform, error)
          engagement.setStatus(thread, detail)
          return respond(502, detail)
        }
        if (sessions.get(request) !== session || !state.caseAccess || !state.threads.includes(thread) || !validSnapshot()) {
          return respond(409, 'Access or conversation changed. Try again.')
        }
        if (!history) {
          engagement.setStatus(thread, 'Account identity verified', false, true)
          return respond(200)
        }
        if (!engagement.permitted(thread) || engagement.pending.has(thread.id)) return respond(409, 'Conversation changed.')
        const known = new Set(thread.messages.map(message => message.platformId))
        const messages = []
        const indicators = []
        for (const entry of entries) {
          if (known.has(entry.id) || entry.time >= Date.parse(caseFile.approvedAt)) continue
          if (thread.messages.length + messages.length >= caseFile.maxMessages) break
          known.add(entry.id)
          const id = thread.id + '-MSG-' + (thread.messages.length + messages.length + 1)
          const message = { id, threadId: thread.id, platformId: entry.id, platformTime: new Date(entry.time).toISOString(),
            at: timestamp(), historical: true, author: entry.sender === channel.counterpart ? 'Counterpart' : 'Platform account',
            delivery: entry.sender === channel.counterpart ? 'Received' : 'Sent', attachmentIds: entry.attachments,
            body: entry.body || '[Attachment reference]' }
          if (sensitive.test(message.body)) {
            message.sealedHash = vault.seal(id, message.body)
            message.body = '[Sensitive message withheld]'
          } else if (message.author === 'Counterpart') indicators.push(...extractIndicators(message))
          messages.push(message)
        }
        const updated = { ...thread, messages: [...thread.messages, ...messages], indicators: [...thread.indicators, ...indicators] }
        const event = { id: uid(), at: timestamp(), actor: session.role, caseId: caseFile.id, threadId: thread.id, kind: 'Evidence',
          label: 'Authorized history imported', detail: messages.length + ' earlier records', sources: messages.map(item => item.id) }
        const imported = { ...state, threads: state.threads.map(item => item === thread ? updated : item), events: [event, ...state.events],
          fraudReviews: { ...state.fraudReviews, [thread.id]: 'Pending' } }
        commit(suggestAssociations(imported, updated, indicators))
        return respond(200, undefined, { count: messages.length })
      }

      if (request.url === '/original') {
        const message = state.threads.flatMap(thread => thread.messages).find(item => item.id === input.messageId)
        if (!message?.sealedHash) return respond(404, 'Sealed original unavailable.')
        if (typeof input.reason !== 'string' || !input.reason.trim() || input.reason.length > 300 || sensitive.test(input.reason)) {
          return respond(400, 'Enter a review reason without sensitive details.')
        }
        const allowed = sessions.authenticate({ role: session.role, password: input.password })
        const event = { id: uid(), at: timestamp(), actor: session.role, kind: 'Evidence', caseId: caseFile.id,
          threadId: message.threadId, sources: [message.id], label: allowed ? 'Sealed original review' : 'Sealed review denied',
          detail: input.reason.trim() }
        commit({ ...state, events: [event, ...state.events] })
        if (!allowed) return respond(403, 'Investigator password required.')
        const body = vault.original(message)
        if (!body) return respond(410, 'The sealed original has expired or is unavailable.')
        return respond(200, undefined, { body })
      }

      if (request.url === '/analyze') {
        const thread = state.threads.find(item => item.id === input.threadId)
        const message = thread?.messages.find(item => item.id === input.messageId && item.author === 'Counterpart')
        if (!model || !message || message.sealedHash || message.body === '[Sensitive message withheld]' || sensitive.test(message.body)) {
          return respond(409, 'Select an unsealed incoming message and enable local Ollama.')
        }
        if (thread.modelFindings?.some(item => item.source === message.id)) return respond(409, 'This message already has an AI finding.')
        const finding = await analyzeMessage(thread, message).catch(() => undefined)
        const latest = state.threads.find(item => item.id === thread.id)
        if (sessions.get(request) !== session || !state.caseAccess || state.cases[0] !== caseFile ||
            !latest?.messages.includes(message) || latest.modelFindings?.some(item => item.source === message.id) || !validSnapshot()) {
          return respond(409, 'The source or access changed. Try again.')
        }
        if (finding === undefined) return respond(502, 'Ollama was unavailable or returned a finding without a matching source quote.')
        const event = { id: uid(), at: timestamp(), actor: 'Ollama', kind: 'Agent', caseId: caseFile.id, threadId: thread.id,
          label: 'Local message analysis', detail: finding?.category ?? 'No pattern suggested', sources: [message.id] }
        const updated = finding ? { ...latest, modelFindings: [...latest.modelFindings ?? [], finding] } : latest
        commit({ ...state, threads: state.threads.map(item => item === latest ? updated : item), events: [event, ...state.events] })
        return respond(200, undefined, { found: !!finding })
      }
      if (request.url === '/prior-record') {
        const batch = input.records ?? [input]
        if (!Array.isArray(batch) || !batch.length || batch.length > 50) return respond(400, 'Import 1–50 records at a time.')
        const priorRecords = [...state.priorRecords ?? []]
        const events = []
        for (const [index, record] of batch.entries()) {
          const { caseRef, source, original, platform } = record ?? {}
          const row = 'Record ' + (index + 1) + ' · '
          if (typeof platform !== 'string' || !Object.hasOwn(platforms, platform) ||
              ![caseRef, source].every(value => typeof value === 'string' && /^[\w./-]{1,100}$/.test(value)) ||
              caseRef === caseFile.ref || typeof original !== 'string' || !original.trim() || original.length > 2000 || sensitive.test(original)) {
            return respond(400, row + 'Use a different case reference, a source ID, a supported platform and a non-sensitive original message.')
          }
          if (priorRecords.some(item => item.caseRef === caseRef && item.source === source)) return respond(409, row + 'This source is already imported.')
          if (!extractIndicators({ id: source, body: original }).length) return respond(400, row + 'No supported indicators found in the source.')
          priorRecords.push({ caseRef, source, original, platform })
          events.push({ id: uid(), at: timestamp(), actor: session.role, kind: 'Evidence', caseId: caseFile.id,
            label: 'Prior intelligence imported', detail: [caseRef, platform, source].join(' · ') })
        }
        commit({ ...state, priorRecords, events: [...events, ...state.events] })
        return respond(200, undefined, { count: batch.length })
      }
      if (request.url === '/export') {
        const { format, threadId, includePending } = input
        if (!state.allowDownloads) return respond(403, 'The administrator has disabled downloads.')
        if (!['PDF', 'CSV', 'JSON', 'XLSX'].includes(format) || typeof includePending !== 'boolean' ||
            (threadId !== undefined && !state.threads.some(thread => thread.id === threadId))) {
          return respond(400, 'Check the requested report format and scope.')
        }
        const { item, blob } = await generateExport({ ...state, connectors: engagement.status,
          accountConnections: engagement.accountConnections }, caseFile, format, includePending, threadId)
        const bytes = Buffer.from(await blob.arrayBuffer())
        if (sessions.get(request) !== session || !state.caseAccess || !state.allowDownloads) {
          return respond(403, 'Download permission changed.')
        }
        if (state.cases[0] !== caseFile || !validSnapshot()) return respond(409, 'The case changed. Try again.')
        commit(reducer(state, { type: 'export', role: session.role, file: item }))
        response.writeHead(200, {
          'Content-Type': blob.type, 'Content-Disposition': 'attachment; filename="' + item.name + '"',
          'X-File-Id': item.id, 'X-File-Name': item.name, 'X-SHA256': item.hash, 'X-Exported-At': item.at,
        })
        return response.end(bytes)
      }

      if (request.url === '/suggest') {
        const thread = state.threads.find(item => item.id === input.threadId)
        if (!model || !thread?.draft || thread.status !== 'Active' || thread.mode !== 'Suggest') {
          return respond(409, 'An enabled local model and an active suggested reply are required.')
        }
        const question = await generateQuestion(thread, caseFile.objective, nextFocus(state, thread)).catch(() => null)
        if (!question) return respond(503, 'Local model unavailable or unsuitable reply. The original draft is still available.')
        if (sessions.get(request) !== session || !state.caseAccess) return respond(403, 'Access changed.')
        if (!state.threads.includes(thread) || !validSnapshot()) return respond(409, 'The conversation changed. Check the latest draft.')
        const next = reducer(state, { type: 'draft', role: session.role, threadId: thread.id, text: question })
        commit({ ...next, threads: next.threads.map(item => item.id === thread.id ? { ...item, draftSource: 'Ollama' } : item) })
        return respond(200)
      }

      if (request.url !== '/actions') return respond(404, 'Unknown endpoint.')
      const action = input.action
      if (!action || !validAction(action)) return respond(400, 'Check the message or action and try again.')
      if (action.type !== 'receive' && [action.note, action.text, action.reason, action.question, action.value].some(value => value && sensitive.test(value))) {
        return respond(400, 'Remove sensitive information before saving.')
      }
      const permissionChange = ['set-downloads', 'set-case-access'].includes(action.type)
      if (permissionChange !== admin) return respond(403, 'This role cannot perform that action.')
      const thread = state.threads.find(item => item.id === action.threadId)
      const sessionCheck = () => sessions.get(request) === session
      const origin = 'http://127.0.0.1:' + request.socket.localPort + '/api/live/shop'
      if (action.type === 'receive') {
        if (!thread || !isLocalChannel(thread.platform)) return respond(403, 'Test Sender only accepts local conversations.')
        if (thread.messages.some(message => message.requestId === action.requestId)) return respond(200)
        const accepted = engagement.receive(thread, { body: action.body, requestId: action.requestId })
        return accepted ? respond(200) : respond(409, 'Check approval, pause, pending drafts and case limits.')
      }
      if (action.type === 'shop') {
        const accepted = await engagement.shop(thread, origin, sessionCheck)
        return accepted ? respond(200) : respond(409, 'Shop unavailable. Check approval, Chrome and conversation status.')
      }
      if (action.type === 'send') {
        if (!thread) return respond(409, 'Conversation unavailable.')
        const accepted = await engagement.deliver(thread, {
          type: 'send', role: session.role, threadId: thread.id, message: action.message,
        }, origin, sessionCheck)
        return accepted ? respond(200) : respond(409, 'Reply blocked or delivery failed. Check the question and conversation status.')
      }
      if (action.type === 'draft' && engagement.pending.has(action.threadId)) return respond(409, 'Delivery in progress.')
      let next
      if (action.type === 'scope') {
        if (engagement.pending.size) return respond(409, 'Wait for the current delivery to finish.')
        const scope = validatedScope(action.scope, state)
        if (!scope) return respond(400, 'Check the approved accounts, complaint details and engagement limits.')
        next = reducer(state, { type: 'scope', scope, caseId: caseFile.id, revision: action.revision, role: session.role })
      } else if (action.type === 'approval' && action.decision === 'Approved' && !scopeAvailable(caseFile)) {
        return respond(409, 'Account configuration changed. Review the available accounts and submit a new scope.')
      } else if (action.type === 'new-case') {
        if (engagement.pending.size) return respond(409, 'Wait for the current delivery to finish.')
        records.archive(state)
        engagement.resetStatus()
        next = { ...newCase(), allowDownloads: state.allowDownloads }
      } else {
        next = reducer(state, { ...action, role: session.role })
      }
      if (next === state) return respond(409, 'Action unavailable. Check approval, pause, pending drafts and case limits.')
      commit(next)
      respond(200)
    } catch (error) {
      console.error('Local demo error', error.message)
      if (!response.headersSent) respond(500, 'The local demo could not save or load the case.')
      else response.end()
    }
  }

  return { handle, close: () => { engagement.close(); sessions.close(); vault.close() } }
}
