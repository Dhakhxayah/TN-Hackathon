import { associationClue, caseClues } from './clues'
import { testChannel, addDemoCoverage, makeIndicator, makeThread, seed, timestamp, uid } from './model'
import type { AppState, CaseFile, ClueReview, Event, Indicator, Message, Mode, Role, Thread } from './model'
import { selectReply } from './replies'
import { accountProfile } from './profile'

const storageKey = 'tn-honeypot-poc-v1'

export function loadState() {
  try {
    const saved = localStorage.getItem(storageKey)
    return saved ? addDemoCoverage(JSON.parse(saved) as AppState) : seed()
  } catch {
    return seed()
  }
}

export function saveState(state: AppState) {
  try {
    localStorage.setItem(storageKey, JSON.stringify(state))
  } catch {
    // The current session can continue if browser storage is unavailable.
  }
}

type Control = 'Pause' | 'Resume' | 'Take over' | 'Hand back' | 'Stop & close' | 'Escalate'

export type Action =
  | { type: 'create'; caseFile: CaseFile; role: Role }
  | { type: 'rescope'; caseId: string; objective: string; role: Role }
  | { type: 'approval'; caseId: string; decision: CaseFile['approval']; role: Role; reason?: string; mode?: Mode }
  | { type: 'control'; threadId: string; control: Control; role: Role; reason?: string }
  | { type: 'global'; role: Role }
  | { type: 'mode'; threadId: string; mode: Mode; role: Role }
  | { type: 'receive'; threadId: string; body: string; requestId: string; role: Role }
  | { type: 'simulate'; threadId: string; variant?: 'surprise' | 'blocked'; role: Role }
  | { type: 'send'; threadId: string; role: Role; message?: string; automatic?: boolean }
  | { type: 'draft'; threadId: string; text?: string; role: Role }
  | { type: 'annotate'; threadId: string; text: string; role: Role }
  | { type: 'indicator'; threadId: string; indicatorId: string; review: Indicator['review']; note?: string; role: Role }
  | { type: 'association'; associationId: string; decision: AppState['associations'][number]['decision']; reason?: string; role: Role }
  | { type: 'clue-review'; caseId: string; clueId: string; status: ClueReview['status']; note?: string; role: Role }
  | { type: 'clue-report'; caseId: string; clueId: string; include: boolean; role: Role }
  | { type: 'fraud'; threadId: string; review: Indicator['review']; role: Role }
  | { type: 'profile-review'; threadId: string; fieldId: string; review: Indicator['review']; role: Role }
  | { type: 'follow-up'; threadId: string; question: string; role: Role }
  | { type: 'export'; file: AppState['exports'][number]; role: Role }
  | { type: 'set-case-access'; role: Role; allowed: boolean }
  | { type: 'set-downloads'; role: Role; allowed: boolean }
  | { type: 'reset'; role: Role }

export const isInvestigator = (role: Role) => role === 'Investigator'
export const canDownload = (state: AppState, role: Role) => isInvestigator(role) && state.allowDownloads

function log(state: AppState, kind: Event['kind'], actor: string, label: string, detail: string, caseId?: string, threadId?: string, evidence?: Pick<Event, 'sources' | 'clueId'>): AppState {
  return { ...state, events: [{ id: uid(), at: timestamp(), actor, label, detail, caseId, threadId, kind, ...evidence }, ...state.events] }
}

function replaceThread(state: AppState, thread: Thread) {
  return { ...state, threads: state.threads.map(item => item.id === thread.id ? thread : item) }
}

function addMessage(thread: Thread, author: Message['author'], body: string): Message {
  return {
    id: `${thread.id}-MSG-${thread.messages.length + 1}`, threadId: thread.id, author, body, at: timestamp(),
    delivery: author === 'Counterpart' ? 'Received' : 'Delivered',
  }
}

const fixtures = [
  {
    body: 'The fictional listing shows Demo Trading Desk, @demo_trading, demo@example.test and +91 90000 11111. The payment ID displayed is tradepro88@ybl.',
    indicators: [['Name', 'Demo Trading Desk'], ['Username', '@demo_trading'], ['Email', 'demo@example.test'], ['Phone', '+91 90000 11111'], ['UPI ID', 'tradepro88@ybl']],
    draft: 'Is there a public listing associated with those details?',
  },
  {
    body: 'A cousin listed a different payment reference: T-DEMO-WALLET-000000000000000001. The listing also points to example-shop.test.',
    indicators: [['Wallet', 'T-DEMO-WALLET-000000000000000001'], ['Website', 'example-shop.test'], ['Associate', 'A cousin']],
    draft: 'Which network does that wallet reference use?',
  },
  {
    body: 'The demo record lists network TRC20, bank reference DEMO-BANK-0001, and a claimed office in Mumbai.',
    indicators: [['Bank account', 'DEMO-BANK-0001'], ['Location', 'Mumbai'], ['Network', 'TRC20']],
    draft: 'Which details on the listing are publicly documented?',
  },
  {
    body: 'The example listing calls the scheme Demo Growth Plan. It includes profile example.test/demo and a reference to an Instagram account.',
    indicators: [['Scheme', 'Demo Growth Plan'], ['Profile URL', 'example.test/demo'], ['Platform account', 'Instagram account']],
    draft: 'Is there any supporting documentation for the listing?',
  },
]

function extractIndicators(message: Message) {
  const patterns: [string, RegExp][] = [
    ['Phone', /(?:\+91[ -]?)?\b\d{5}[ -]?\d{5}\b/g],
    ['Email', /\b[\w.+-]+@[\w-]+(?:\.[\w-]+)+\b/g],
    ['UPI ID', /\b[\w.-]+@[a-z][a-z0-9-]*\b(?!\.\w)/gi],
    ['Wallet', /\bT-DEMO-WALLET-[A-Z0-9-]+\b/gi],
    ['Network', /\b(?:TRC20|ERC20|BEP20)\b/gi],
  ]
  return patterns.flatMap(([type, pattern]) => {
    const values = new Set(message.body.match(pattern) ?? [])
    return [...values].map(value => ({ ...makeIndicator(message, type, value), id: uid() }))
  })
}

function findAssociations(state: AppState, thread: Thread, indicators: Indicator[]) {
  const additions: AppState['associations'] = []
  for (const indicator of indicators) {
    if (!['Phone', 'UPI ID', 'Wallet'].includes(indicator.type)) continue
    for (const other of state.threads) {
      if (other.caseId !== thread.caseId || other.id === thread.id || (other.platform === thread.platform && thread.platform !== testChannel)) continue
      const match = other.indicators.find(item => item.type === indicator.type && item.value === indicator.value)
      if (!match) continue
      const existing = [...state.associations, ...additions].some(item => item.threadIds.includes(thread.id) && item.threadIds.includes(other.id) && item.value === indicator.value)
      if (existing) continue
      additions.push({
        id: uid(), caseId: thread.caseId, threadIds: [thread.id, other.id], label: `Shared ${indicator.type.toLowerCase()}`,
        value: indicator.value, tier: 'Exact', sources: [...indicator.sources, ...match.sources], decision: 'Pending',
      })
    }
  }
  return additions
}

export function reducer(state: AppState, action: Action): AppState {
  if (action.type === 'reset') {
    return action.role === 'Administrator' ? { ...seed(), allowDownloads: state.allowDownloads } : state
  }
  if (action.type === 'set-case-access') {
    if (action.role !== 'Administrator' || action.allowed === state.caseAccess) return state
    return log({ ...state, caseAccess: action.allowed }, 'Control', action.role,
      'Case access updated', action.allowed ? 'Investigator access granted' : 'Investigator access revoked', state.cases[0].id)
  }
  if (action.type === 'set-downloads') {
    if (action.role !== 'Administrator' || state.allowDownloads === action.allowed) return state
    return log({ ...state, allowDownloads: action.allowed }, 'Control', action.role,
      'Download permission updated', action.allowed ? 'Investigator downloads enabled' : 'Investigator downloads disabled')
  }

  if (!isInvestigator(action.role)) return state

  if (action.type === 'create') {
    const caseFile = action.caseFile
    if (!caseFile.ref.trim() || !caseFile.objective.trim() || !caseFile.leads.length ||
        caseFile.leads.some(lead => !lead.counterpart.trim() || !lead.account.trim()) ||
        state.cases.some(item => item.ref.toLowerCase() === caseFile.ref.toLowerCase())) return state
    return log({
      ...state, cases: [...state.cases, caseFile],
      threads: [...state.threads, ...caseFile.leads.map((lead, index) =>
        makeThread(lead, caseFile.id, caseFile.liveDemo ? `${caseFile.ref}-${index + 1}` : undefined))],
    }, 'Approval', action.role, 'Engagement approval requested', caseFile.ref, caseFile.id)
  }

  if (action.type === 'rescope') {
    const caseFile = state.cases.find(item => item.id === action.caseId)
    if (!caseFile || !action.objective.trim() || action.objective.trim() === caseFile.objective) return state
    return log({
      ...state,
      cases: state.cases.map(item => item.id === caseFile.id ? { ...item, objective: action.objective.trim(), approval: 'Awaiting approval', approvedAt: undefined } : item),
      threads: state.threads.map(item => item.caseId === caseFile.id && ['Active', 'Manual', 'Paused', 'Awaiting approval'].includes(item.status)
        ? { ...item, status: 'Awaiting approval', draft: undefined, sendAt: undefined } : item),
    }, 'Approval', action.role, 'Scope change requested', action.objective, caseFile.id)
  }

  if (action.type === 'approval') {
    const caseFile = state.cases.find(item => item.id === action.caseId)
    if (caseFile?.approval !== 'Awaiting approval' || (action.decision === 'Rejected' && !action.reason?.trim())) return state
    return log({
      ...state,
      cases: state.cases.map(item => item.id === caseFile.id ? { ...item, approval: action.decision, approvedAt: action.decision === 'Approved' ? timestamp() : undefined } : item),
      threads: state.threads.map(item => item.caseId === caseFile.id && item.status === 'Awaiting approval' && action.decision === 'Approved'
        ? { ...item, status: state.paused ? 'Paused' : 'Active', mode: action.mode ?? item.mode } : item),
    }, 'Approval', action.role, `Engagement scope ${action.decision.toLowerCase()}`, action.reason ?? caseFile.objective, caseFile.id)
  }

  if (action.type === 'global') {
    if (state.paused) return log({ ...state, paused: false }, 'Control', action.role, state.cases[0]?.liveDemo ? 'Global pause cleared' : 'Global AI pause cleared', 'Conversation pauses remain in place.')
    const pausedThreads = state.threads.filter(thread => thread.status === 'Active')
    const next: AppState = {
      ...state,
      paused: true,
      threads: state.threads.map(thread => thread.status === 'Active' ? { ...thread, status: 'Paused', sendAt: undefined } : thread),
    }
    const audited = pausedThreads.reduce((result, thread) => log(result, 'Control', action.role, 'Conversation paused', state.cases[0]?.liveDemo ? 'Global pause activated' : 'Global AI pause activated', thread.caseId, thread.id), next)
    return log(audited, 'Control', action.role, state.cases[0]?.liveDemo ? 'All automation paused' : 'All AI paused', `${pausedThreads.length} active conversations paused`)
  }

  if (action.type === 'association') {
    const item = state.associations.find(match => match.id === action.associationId)
    if (!item || item.decision === action.decision) return state
    const clue = associationClue(item)
    const existing = caseClues(state, item.caseId).find(review => review.clue.id === clue.id)
    const note = action.reason?.trim()
    let review: ClueReview | undefined
    if (action.decision === 'Needs evidence') {
      review = { clue, status: 'Follow-up', note, includeInReport: true }
    } else if (existing?.status === 'Follow-up' && (action.decision === 'Approved' || action.decision === 'Rejected')) {
      review = { ...existing, status: 'Completed', note }
    }
    const next = {
      ...state,
      associations: state.associations.map(match => match.id === item.id ? { ...match, decision: action.decision } : match),
      clueReviews: review ? { ...state.clueReviews, [clue.id]: review } : state.clueReviews,
    }
    return log(next, 'Evidence', action.role, `Association ${action.decision.toLowerCase()}`,
      [item.value, note].filter(Boolean).join(' · '), item.caseId, undefined, { sources: item.sources })
  }

  if (action.type === 'clue-review' || action.type === 'clue-report') {
    const review = caseClues(state, action.caseId).find(item => item.clue.id === action.clueId)
    if (!review) return state
    const { clue } = review
    const evidence = { sources: clue.sources, clueId: clue.id }
    if (action.type === 'clue-report') {
      if (review.includeInReport === action.include || review.status === 'Dismissed') return state
      const next = { ...state, clueReviews: { ...state.clueReviews, [clue.id]: { ...review, includeInReport: action.include } } }
      return log(next, 'Evidence', action.role, action.include ? 'Clue included in report' : 'Clue removed from report', clue.title, clue.caseId, undefined, evidence)
    }
    const { status } = action
    const note = action.note?.trim()
    if (status === review.status || ((status === 'Dismissed' || status === 'Completed') && !note)) return state
    const statusLabels = { 'Needs review': 'Clue reopened', 'Follow-up': 'Clue follow-up created', Completed: 'Clue follow-up completed', Dismissed: 'Clue dismissed' }
    const includeInReport = status === 'Follow-up' || (status !== 'Dismissed' && review.includeInReport)
    const next = { ...state, clueReviews: { ...state.clueReviews, [clue.id]: { clue, status, note, includeInReport } } }
    return log(next, 'Evidence', action.role, statusLabels[status], [clue.title, note].filter(Boolean).join(' · '), clue.caseId, undefined, evidence)
  }

  if (action.type === 'export' && canDownload(state, action.role)) {
    return log({ ...state, exports: [action.file, ...state.exports] }, 'Evidence', action.role, 'Evidence export created', action.file.name, action.file.caseId)
  }

  if (!('threadId' in action)) return state
  const thread = state.threads.find(item => item.id === action.threadId)
  if (!thread) return state
  const caseFile = state.cases.find(item => item.id === thread.caseId)!
  const approved = caseFile.approval === 'Approved'
  const record = (next: Thread, kind: Event['kind'], label: string, detail: string, actor: string = action.role) =>
    log(replaceThread(state, next), kind, actor, label, detail, thread.caseId, thread.id)

  if (action.type === 'indicator') {
    const indicator = thread.indicators.find(item => item.id === action.indicatorId)
    if (!indicator) return state
    return record({
      ...thread,
      indicators: thread.indicators.map(item => item.id === indicator.id ? { ...item, review: action.review, note: action.note ?? item.note } : item),
    }, 'Evidence', `Indicator ${action.review.toLowerCase()}`, indicator.value)
  }

  if (action.type === 'annotate' && action.text.trim()) {
    return record({ ...thread, annotations: [...thread.annotations, action.text.trim()] }, 'Evidence', 'Annotation added', thread.counterpart)
  }

  if (action.type === 'profile-review') {
    const profile = accountProfile(state, caseFile, thread)
    const field = [...profile.findings, ...profile.contradictions].find(item => item.id === action.fieldId)
    if (!field || field.review === action.review) return state
    const profileReviews = { ...state.profileReviews, [`${thread.id}/${field.id}`]: action.review }
    return log({ ...state, profileReviews }, 'Evidence', action.role, `Profile field ${action.review.toLowerCase()}`, field.label, thread.caseId, thread.id)
  }

  if (action.type === 'follow-up') {
    const question = action.question.trim()
    const followups = thread.followups ?? []
    if (!question || followups.includes(question)) return state
    return record({ ...thread, followups: [...followups, question] }, 'Evidence', 'Follow-up task added', question)
  }

  if (action.type === 'fraud') {
    return log({ ...state, fraudReviews: { ...state.fraudReviews, [thread.id]: action.review } },
      'Evidence', action.role, `Fraud assessment ${action.review.toLowerCase()}`, caseFile.category, thread.caseId, thread.id)
  }

  if (action.type === 'control' && approved) {
    const control = action.control
    const status = thread.status
    const available = status === 'Active' || status === 'Paused' || status === 'Manual'
    if (!available) return state
    if (control === 'Escalate') {
      return record({ ...thread, flags: [...thread.flags, 'Investigator flagged this conversation for review.'] }, 'Alert', 'Conversation flagged for investigator review', thread.counterpart)
    }
    if (control === 'Pause' && status === 'Active') return record({ ...thread, status: 'Paused', sendAt: undefined }, 'Control', 'Conversation paused', thread.counterpart)
    if (control === 'Resume' && status === 'Paused' && !state.paused) return record({ ...thread, status: 'Active' }, 'Control', 'Conversation resumed', thread.counterpart)
    if (control === 'Take over' && status !== 'Manual') return record({ ...thread, status: 'Manual', sendAt: undefined, draft: caseFile.liveDemo ? undefined : thread.draft }, 'Control', 'Investigator took over', thread.counterpart)
    if (control === 'Hand back' && status === 'Manual' && !state.paused) return record({ ...thread, status: 'Active' }, 'Control', thread.platform === testChannel ? 'Control returned to automation' : 'Control returned to AI', thread.counterpart)
    if (control === 'Stop & close' && action.reason?.trim()) return record({ ...thread, status: 'Completed', draft: undefined, sendAt: undefined }, 'Control', 'Conversation closed', action.reason)
    return state
  }

  if (action.type === 'mode' && approved && thread.mode !== action.mode) {
    return record({ ...thread, mode: action.mode, sendAt: undefined }, 'Control', 'Autonomy mode changed', action.mode)
  }

  if (action.type === 'draft' && thread.status === 'Active' && !state.paused && approved) {
    return record({ ...thread, draft: action.text, draftSource: action.text ? 'Investigator' : undefined, sendAt: undefined }, 'Control', action.text ? 'Draft edited' : 'Draft cancelled', thread.counterpart)
  }

  const withinLimits = thread.messages.length < caseFile.maxMessages &&
    (!caseFile.approvedAt || caseFile.id === 'demo-case' || Date.now() - new Date(caseFile.approvedAt).getTime() < caseFile.maxHours * 3_600_000)
  const active = thread.status === 'Active' && !state.paused && approved && withinLimits
  if (action.type === 'receive' && active && thread.platform === testChannel && !thread.draft) {
    if (thread.messages.some(message => message.requestId === action.requestId)) return state
    const inbound = { ...addMessage(thread, 'Counterpart', action.body), requestId: action.requestId }
    const indicators = extractIndicators(inbound)
    const reply = selectReply(thread, inbound.body, indicators)
    const next = { ...thread, messages: [...thread.messages, inbound], indicators: [...thread.indicators, ...indicators] }
    const canReply = next.messages.length < caseFile.maxMessages
    if (canReply && thread.mode === 'Autonomous') next.messages.push(addMessage(next, 'Local classifier', reply))
    if (canReply && thread.mode === 'Suggest') {
      next.draft = reply
      next.draftSource = 'Local classifier'
    }
    let result = record(next, 'Agent', 'Synthetic message received', thread.counterpart, 'Internal Test Channel')
    if (indicators.length) {
      result = log(result, 'Agent', 'Indicators extracted', indicators.map(item => item.type).join(', '), thread.caseId, thread.id, 'Rule engine', { sources: [inbound.id] })
    }
    if (canReply) {
      result = log(result, 'Agent', next.draft ? 'Reply suggested' : 'Reply sent to Test Sender', reply, thread.caseId, thread.id, 'Local classifier', { sources: [inbound.id] })
    }
    const matches = findAssociations(state, thread, indicators)
    if (!matches.length) return result
    return log({ ...result, associations: [...result.associations, ...matches] }, 'Agent', 'Shared identifier suggested', matches.map(item => item.value).join(', '), thread.caseId, thread.id, 'Rule engine', { sources: matches.flatMap(item => item.sources) })
  }

  if (action.type === 'simulate' && active && thread.platform !== testChannel) {
    if (action.variant === 'blocked') {
      return record({ ...thread, flags: [...thread.flags, 'Blocked action · Credential or OTP request prevented by policy P-03.'] },
        'Alert', 'Simulated OTP request blocked', 'The policy stopped the draft before it could be sent.', 'Policy engine')
    }
    const index = action.variant === 'surprise' ? 1 : thread.step
    const fixture = fixtures[index]
    if (!fixture || (action.variant === 'surprise' && thread.indicators.some(item => item.type === 'Wallet'))) return state
    const inbound = addMessage(thread, 'Counterpart', fixture.body)
    const indicators = fixture.indicators.map(([type, value]) =>
      makeIndicator(inbound, type, value, ['Name', 'Location', 'Associate'].includes(type) ? 'Unverified claim' : 'Observed identifier'))
    const next: Thread = {
      ...thread, step: Math.max(thread.step, index + 1), messages: [...thread.messages, inbound],
      indicators: [...thread.indicators, ...indicators], draft: fixture.draft, sendAt: undefined,
    }
    const canReply = next.messages.length < caseFile.maxMessages
    if (next.mode === 'Autonomous' && canReply) {
      next.messages.push(addMessage(next, 'AI agent', fixture.draft))
      next.draft = undefined
    }
    if (next.mode === 'Supervised' && canReply) next.sendAt = Date.now() + 10_000
    const matches = findAssociations(state, thread, indicators)
    const received = record(next, 'Agent', 'Simulated message received', thread.counterpart, 'Conversation agent')
    const extracted = log(received, 'Agent', 'Indicators extracted', indicators.map(item => item.type).join(', '), thread.caseId, thread.id)
    const replied = log(extracted, 'Agent', next.draft ? 'AI reply drafted' : 'Simulated AI reply sent', fixture.draft, thread.caseId, thread.id)
    return matches.length
      ? log({ ...replied, associations: [...replied.associations, ...matches] }, 'Agent', 'Cross-platform association suggested', matches.map(item => item.value).join(', '), thread.caseId, thread.id)
      : replied
  }

  if (action.type === 'send' && thread.platform === testChannel && thread.status !== 'Manual' && action.message !== undefined) return state
  if (action.type === 'send' && withinLimits && approved && (active || thread.status === 'Manual')) {
    if (action.automatic && (!active || !thread.sendAt || thread.sendAt > Date.now())) return state
    const body = (action.message ?? thread.draft)?.trim()
    if (!body || (thread.contact === 'Inbound only' && !thread.messages.some(item => item.author === 'Counterpart'))) return state
    const author = thread.status === 'Manual' ? 'Investigator' : thread.platform === testChannel ? thread.draftSource ?? 'Investigator' : 'AI agent'
    return record({
      ...thread, messages: [...thread.messages, addMessage(thread, author, body)], draft: undefined, draftSource: undefined, sendAt: undefined,
    }, 'Agent', thread.platform === testChannel ? 'Reply sent to Test Sender' : 'Simulated reply recorded', thread.counterpart, action.automatic ? 'Conversation agent' : action.role)
  }
  return state
}
