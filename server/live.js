import { createSessions } from './auth.js'
import { createRecords, appendEvidence, verifyEvidence } from './records.js'
import { model, generateQuestion } from './ollama.js'
import { generateExport } from '../src/evidence.ts'
import { homedir } from 'node:os'
import { join } from 'node:path'
import { blankCase, initialLead, testChannel, uid } from '../src/model.ts'
import { reducer } from '../src/store.ts'

const directory = process.env.CASE_TRACE_DEMO_DIR || join(homedir(), '.case-trace', 'live-demo')

function newCase() {
  const caseFile = {
    ...blankCase(),
    liveDemo: true,
    ref: 'LIVE-' + uid().slice(0, 8).toUpperCase(),
    objective: 'Review fictional contact and payment identifiers in two test conversations.',
    background: 'A fictional investment offer appeared under two different account names.',
    leads: ['Demo Desk A', 'Demo Desk B'].map(counterpart => ({
      ...initialLead(), platform: testChannel, counterpart, account: 'Local Test Sender',
    })),
  }
  const empty = {
    cases: [], threads: [], associations: [], events: [], exports: [],
    paused: false, allowDownloads: true, caseAccess: true, evidenceChain: [], fraudReviews: {},
  }
  return reducer(empty, { type: 'create', caseFile, role: 'Investigator' })
}

function validAction(action) {
  const text = value => typeof value === 'string' && value.trim().length > 0 && value.length <= 1000
  const optional = value => value === undefined || value === '' || text(value)
  const review = ['Pending', 'Accepted', 'Rejected'].includes(action.review)
  switch (action.type) {
    case 'receive': return text(action.body) && text(action.requestId)
    case 'approval': return ['Approved', 'Rejected'].includes(action.decision) &&
      ['Suggest', 'Autonomous'].includes(action.mode) && optional(action.reason)
    case 'control': return ['Pause', 'Resume', 'Take over', 'Hand back', 'Stop & close', 'Escalate'].includes(action.control) && optional(action.reason)
    case 'mode': return ['Suggest', 'Autonomous'].includes(action.mode)
    case 'send': return optional(action.message) && !action.automatic
    case 'draft': return optional(action.text)
    case 'annotate': return text(action.text)
    case 'indicator': return review && optional(action.note)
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
    if (body.length > 16384) throw new Error('Request too large')
  }
  return JSON.parse(body)
}

export function createLiveDemo() {
  const records = createRecords(directory, newCase)
  const clients = new Map()
  const sessions = createSessions(directory, session => {
    for (const [client, owner] of clients) {
      if (owner === session) client.end()
    }
  })
  let state

  function sendSnapshot(client, session) {
    let data
    if (session.role === 'Administrator') {
      data = {
        caseId: state.cases[0].id, ref: state.cases[0].ref,
        allowDownloads: state.allowDownloads, caseAccess: state.caseAccess,
        events: state.events.filter(item => item.actor === 'Administrator'),
      }
    } else {
      data = state.caseAccess ? { ...state, ollamaModel: model } : { denied: true }
    }
    client.write('data: ' + JSON.stringify(data) + '\n\n')
  }

  function commit(next) {
    const saved = appendEvidence(next)
    records.save(saved)
    state = saved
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

      if (request.url === '/export') {
        const { format, threadId, includePending } = input
        if (!state.allowDownloads) return respond(403, 'The administrator has disabled downloads.')
        if (!['PDF', 'CSV', 'JSON', 'XLSX'].includes(format) || typeof includePending !== 'boolean' ||
            (threadId !== undefined && !state.threads.some(thread => thread.id === threadId))) {
          return respond(400, 'Check the requested report format and scope.')
        }
        const { item, blob } = await generateExport(state, caseFile, format, includePending, threadId)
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
        const question = await generateQuestion(thread, caseFile.objective).catch(() => null)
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
      const permissionChange = ['set-downloads', 'set-case-access'].includes(action.type)
      if (permissionChange !== admin) return respond(403, 'This role cannot perform that action.')
      if (action.type === 'receive') {
        const thread = state.threads.find(item => item.id === action.threadId)
        if (thread?.messages.some(message => message.requestId === action.requestId)) return respond(200)
      }
      let next
      if (action.type === 'new-case') {
        records.archive(state)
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

  return { handle, close: () => sessions.close() }
}
