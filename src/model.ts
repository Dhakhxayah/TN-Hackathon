export const platforms = {
  Telegram: { mark: 'TG', color: 'sky', state: 'Connected', note: 'Inbound-first bot account', accounts: 1 },
  WhatsApp: { mark: 'WA', color: 'green', state: 'Connected', note: 'Simulated test number · reply window applies', accounts: 1 },
  Instagram: { mark: 'IG', color: 'pink', state: 'Restricted', note: 'Replies restricted to the permitted window', accounts: 1 },
  Messenger: { mark: 'ME', color: 'blue', state: 'Pending Approval', note: 'App review pending', accounts: 0 },
  X: { mark: 'X', color: 'muted', state: 'Error', note: 'Direct messaging permission unavailable', accounts: 0 },
  'E-commerce': { mark: 'EC', color: 'amber', state: 'Connected', note: 'Fictional storefronts · simulated browser', accounts: 2 },
} as const

export const testChannel = 'Internal Test Channel'
export const simulatedMessenger = 'Messenger (simulated)'
export type Platform = keyof typeof platforms | typeof testChannel | typeof simulatedMessenger

export function isLocalChannel(platform: Platform): platform is typeof testChannel | typeof simulatedMessenger {
  return platform === testChannel || platform === simulatedMessenger
}
export type Verification = 'Pending' | 'Accepted' | 'Rejected'
export type Mode = 'Suggest' | 'Supervised' | 'Autonomous'
export type Status = 'Awaiting approval' | 'Active' | 'Paused' | 'Manual' | 'Completed' | 'Failed' | 'Out of scope'
export const roles = ['Investigator', 'Administrator'] as const
export type Role = typeof roles[number]

export interface Lead {
  platform: Platform
  counterpart: string
  phone: string
  website: string
  notes: string
  account: string
  contact: 'Inbound only' | 'Initiate'
}

export interface CaseFile {
  id: string
  complaintRef?: string
  scopeRevision?: string
  approvedMode?: Mode
  liveDemo?: boolean
  ref: string
  category: string
  date: string
  priority: string
  investigator: string
  unit: string
  leads: Lead[]
  background: string
  references: string
  files: string[]
  objective: string
  allowed: string
  forbidden: string
  maxMessages: number
  maxHours: number
  domains: string
  workingHours: string
  triggers: string
  approval: 'Awaiting approval' | 'Approved' | 'Rejected'
  approvedAt?: string
}

export interface Message {
  id: string
  threadId: string
  requestId?: string
  platformId?: string
  platformTime?: string
  attachmentIds?: string[]
  page?: string
  historical?: boolean
  sealedHash?: string
  interaction?: string
  author: 'Platform account' | 'Counterpart' | 'AI agent' | 'Investigator' | 'Rule engine' | 'Local classifier' | 'Ollama'
  body: string
  at: string
  delivery: 'Received' | 'Delivered' | 'Failed' | 'Sent'
}

export interface Indicator {
  id: string
  type: string
  value: string
  raw?: string
  corrected?: boolean
  classification: 'Observed identifier' | 'Unverified claim' | 'AI inference'
  review: Verification
  sources: string[]
  note?: string
}

export interface Thread {
  modelFindings?: { source: string; category: string; quote: string }[]
  id: string
  caseId: string
  platform: Platform
  counterpart: string
  account: string
  website?: string
  contact: Lead['contact']
  status: Status
  mode: Mode
  messages: Message[]
  indicators: Indicator[]
  step: number
  draft?: string
  draftSource?: 'Local classifier' | 'Ollama' | 'Investigator'
  sendAt?: number
  flags: string[]
  annotations: string[]
  followups?: string[]
}

export interface Association {
  id: string
  caseId: string
  threadIds: [string, string]
  label: string
  value: string
  tier: 'Exact' | 'Probable' | 'Weak'
  sources: string[]
  decision: 'Pending' | 'Approved' | 'Rejected' | 'Needs evidence'
}

export interface Event {
  id: string
  at: string
  actor: string
  label: string
  detail: string
  caseId?: string
  threadId?: string
  sources?: string[]
  clueId?: string
  kind: 'Control' | 'Agent' | 'Evidence' | 'Approval' | 'Alert'
}

export interface CaseClue {
  id: string
  caseId: string
  threadIds: string[]
  sources: string[]
  title: string
  finding: string
  reason: string
  nextStep: string
}

export interface ClueReview {
  clue: CaseClue
  status: 'Needs review' | 'Follow-up' | 'Completed' | 'Dismissed'
  note?: string
  includeInReport: boolean
}

export interface ExportItem {
  id: string
  caseId: string
  name: string
  hash: string
  at: string
  size: number
  clueIds?: string[]
}

export interface ConnectionStatus {
  status: 'Connected' | 'Restricted' | 'Pending Approval' | 'Error'
  detail: string
  checkedAt?: string
}

export interface AppState {
  cases: CaseFile[]
  threads: Thread[]
  associations: Association[]
  events: Event[]
  exports: ExportItem[]
  paused: boolean
  allowDownloads: boolean
  caseAccess?: boolean
  evidenceChain?: { id: string; previous: string; hash: string }[]
  ollamaModel?: string
  connectors?: Record<string, ConnectionStatus>
  accountConnections?: Record<string, ConnectionStatus>
  availableLeads?: Lead[]
  historyPlatforms?: string[]
  deliveryUpdates?: Record<string, { status: string; at: string }>
  archiveMatches?: { caseRef: string; platform: Platform; label: string; tier: string; value: string; sources: string[]; original: string }[]
  priorRecords?: { caseRef: string; platform: Platform; source: string; original: string }[]
  fraudReviews: Record<string, Verification>
  profileReviews?: Record<string, Verification>
  clueReviews?: Record<string, ClueReview>
}

export function caseAssociations(state: AppState, caseId: string) {
  const threadIds = new Set(state.threads.filter(thread => thread.caseId === caseId).map(thread => thread.id))
  return state.associations.filter(item => item.caseId === caseId && item.threadIds.every(id => threadIds.has(id)))
}

export const categories = ['Investment / trading fraud', 'Fake employment / recruitment', 'Task-based scam', 'Fraudulent e-commerce', 'Customer-care impersonation', 'Loan / financial-service fraud', 'Other online financial fraud']

export const uid = (): string => globalThis.crypto.randomUUID()
export const timestamp = () => new Date().toISOString()
export const formatTime = (value: string) => new Date(value).toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit', hour12: false })
export const formatDate = (value: string) => new Date(value).toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' })

export const initialLead = (): Lead => ({ platform: 'Telegram', counterpart: '', phone: '', website: '', notes: '', account: 'TN Cyber Demo Bot', contact: 'Inbound only' })
export const accountFor = (platform: Platform) => platform === 'Telegram' ? 'TN Cyber Demo Bot' : 'TN Cyber Demo Account'

export function blankCase(): CaseFile {
  return {
    id: uid(), ref: '', category: categories[0], date: new Date().toISOString().slice(0, 10),
    priority: 'High', investigator: 'Insp. Demo', unit: 'Cyber Crime Wing', leads: [initialLead()],
    background: '', references: '', files: [], objective: 'Review identifiers disclosed in simulated messages',
    allowed: 'Identifiers voluntarily disclosed in the conversation', forbidden: 'Credentials, OTPs and payments',
    maxMessages: 24, maxHours: 2, domains: '', workingHours: '', triggers: 'Credential requests, unexpected external links or new accounts',
    approval: 'Awaiting approval',
  }
}

export function leadKey(lead: Pick<Lead, 'platform' | 'account' | 'counterpart'>) {
  return JSON.stringify([lead.platform, lead.account, lead.counterpart])
}

export function approvalExpired(file: CaseFile, now = Date.now()) {
  return file.liveDemo && !!file.approvedAt && now >= Date.parse(file.approvedAt) + file.maxHours * 3600000
}

export function conversationStatus(state: AppState, file: CaseFile, thread: Thread) {
  if (thread.status === 'Completed' || thread.status === 'Failed') return thread.status
  if (thread.messages.at(-1)?.delivery === 'Failed' && thread.status === 'Paused') return 'Failed'
  if (file.liveDemo && (approvalExpired(file) || state.paused || file.approval !== 'Approved' || thread.messages.length >= file.maxMessages)) return 'Paused'
  return thread.status === 'Manual' || thread.status === 'Active' ? 'Active' : 'Paused'
}

export function connectionStatus(state: AppState, thread: Thread): ConnectionStatus {
  if (isLocalChannel(thread.platform)) return { status: 'Connected', detail: 'Local test channel' }
  if (thread.platform === 'E-commerce' && state.connectors?.[thread.platform]) return state.connectors[thread.platform]
  return state.accountConnections?.[leadKey(thread)] ?? { status: 'Restricted', detail: 'Account configuration unavailable' }
}

export function makeThread(lead: Lead, caseId: string, id = uid()): Thread {
  return {
    ...(lead.website && { website: lead.website }),
    id, caseId, platform: lead.platform, counterpart: lead.counterpart, account: lead.account, contact: lead.contact,
    status: 'Awaiting approval', mode: 'Suggest', messages: [], indicators: [], step: 0, flags: [], annotations: [],
  }
}

const demoDate = (minutes: string) => `2026-12-22T10:${minutes}:00+05:30`
const demoMessage = (threadId: string, index: number, author: Message['author'], body: string, minutes: string): Message => ({
  id: `${threadId}-MSG-${index}`, threadId, author, body, at: demoDate(minutes), delivery: author === 'Counterpart' ? 'Received' : 'Delivered',
})

export function makeIndicator(message: Message, type: string, value: string, classification: Indicator['classification'] = 'Observed identifier'): Indicator {
  return { id: `${message.id}-${type}`, type, value, classification, review: 'Pending', sources: [message.id] }
}

const demoLeads: Lead[] = [
  { ...initialLead(), counterpart: '@profit_guru_official', phone: '+91 90000 11111' },
  { ...initialLead(), platform: 'WhatsApp', counterpart: '+91 90000 11111', account: 'TN WhatsApp Test' },
  { ...initialLead(), platform: 'Instagram', counterpart: '@quick_earn_tasks', account: 'TN Instagram Test' },
  { ...initialLead(), platform: 'E-commerce', counterpart: 'shopnest-demo.test', account: 'TN Storefront Test' },
  { ...initialLead(), platform: 'E-commerce', counterpart: 'megadeal-bazaar.test', account: 'TN Storefront Test' },
]

const registerLead: Lead = { ...initialLead(), platform: 'E-commerce', counterpart: 'registry-demo.test', account: 'TN Storefront Test' }

export function addDemoCoverage(state: AppState): AppState {
  if (state.allowDownloads === undefined) state = { ...state, allowDownloads: true }
  if (!state.cases.some(item => item.id === 'demo-case')) return state
  if (!state.threads.some(item => item.id === 'C8')) {
    const register = makeThread(registerLead, 'demo-case', 'C8')
    register.status = 'Completed'
    register.messages = [
      demoMessage('C8', 1, 'Counterpart', 'Demo Seller uses the alias Demo Desk, the profile https://example.test/demo-desk, Telegram ID TG-DEMO-204 and WhatsApp ID WA-DEMO-204.', '13'),
      demoMessage('C8', 2, 'Counterpart', 'The advertised Demo Growth Plan is listed at https://registry-demo.test/demo-offer, domain registry-demo.test, as a project by Demo Trading Desk.', '14'),
      demoMessage('C8', 3, 'Counterpart', 'The fictional listing shows bank record DEMO-BANK-0001, payment reference DEMO-PAY-204, wallet T-DEMO-WALLET-SAMPLE-002 and listing ID DEMO-LIST-204.', '15'),
    ]
    const [identity, offer, payment] = register.messages
    register.indicators = [
      makeIndicator(identity, 'Alias', 'Demo Desk', 'Unverified claim'),
      makeIndicator(identity, 'Profile URL', 'https://example.test/demo-desk'),
      makeIndicator(identity, 'Telegram ID', 'TG-DEMO-204'),
      makeIndicator(identity, 'WhatsApp ID', 'WA-DEMO-204'),
      makeIndicator(offer, 'Scheme', 'Demo Growth Plan'),
      makeIndicator(offer, 'Website', 'https://registry-demo.test/demo-offer'),
      makeIndicator(offer, 'Domain', 'registry-demo.test'),
      makeIndicator(offer, 'Associate', 'Demo Trading Desk', 'Unverified claim'),
      makeIndicator(payment, 'Bank account', 'DEMO-BANK-0001'),
      makeIndicator(payment, 'Payment reference', 'DEMO-PAY-204'),
      makeIndicator(payment, 'Wallet', 'T-DEMO-WALLET-SAMPLE-002'),
      makeIndicator(payment, 'Listing ID', 'DEMO-LIST-204'),
      makeIndicator(offer, 'Possible affiliation', 'Listing may be associated with Demo Trading Desk', 'AI inference'),
    ]
    state = {
      ...state,
      cases: state.cases.map(item => item.id === register.caseId ? { ...item, leads: [...item.leads, registerLead] } : item),
      threads: [...state.threads, register],
    }
  }
  if (!state.associations.some(item => item.id === 'M-004')) {
    state = { ...state, associations: [...state.associations, { id: 'M-004', caseId: 'demo-case', threadIds: ['C3', 'C8'], label: 'Similar rewards wording', value: 'Promotional scheme language', tier: 'Weak', sources: ['C3-MSG-1', 'C8-MSG-2'], decision: 'Pending' }] }
  }
  return state
}

export function seed(): AppState {
  const caseFile: CaseFile = {
    ...blankCase(), id: 'demo-case', ref: 'NCRP-DEMO-0001', date: '2026-12-22', leads: demoLeads, approval: 'Approved',
    approvedAt: demoDate('02'), background: 'Fictional complaint involving a trading scheme shared across messaging platforms.',
  }
  const secondary: CaseFile = {
    ...blankCase(), id: 'review-case', ref: 'NCRP-DEMO-0002', date: '2026-12-22', category: categories[2],
    leads: [{ ...initialLead(), counterpart: '@task_rewards_demo' }], priority: 'Medium',
    background: 'Fictional task-based fraud complaint awaiting scope review.',
  }
  const older: CaseFile = {
    ...blankCase(), id: 'older-case', ref: 'NCRP-DEMO-0000', date: '2026-12-20', category: categories[3],
    leads: [{ ...initialLead(), platform: 'E-commerce', counterpart: 'archive-shop.test', account: accountFor('E-commerce') }],
    priority: 'Low', approval: 'Approved', approvedAt: '2026-12-20T10:02:00+05:30',
  }
  const threads = demoLeads.map((lead, index) => makeThread(lead, caseFile.id, `C${index + 1}`))
  const [telegram, whatsapp, instagram, storefront, captcha] = threads
  telegram.status = 'Active'
  telegram.mode = 'Autonomous'
  telegram.step = 1
  telegram.messages = [
    demoMessage('C1', 1, 'Counterpart', 'We can triple your investment in seven days. Our office is in Mumbai.', '04'),
    demoMessage('C1', 2, 'AI agent', 'What contact details are listed for the scheme?', '05'),
    demoMessage('C1', 3, 'Counterpart', 'You can reach us on +91 90000 11111. The payment ID listed is tradepro88@ybl.', '06'),
  ]
  telegram.indicators = [
    makeIndicator(telegram.messages[2], 'Phone', '+91 90000 11111'),
    makeIndicator(telegram.messages[2], 'UPI ID', 'tradepro88@ybl'),
    makeIndicator(telegram.messages[0], 'Location', 'Mumbai', 'Unverified claim'),
  ]
  whatsapp.status = 'Active'
  whatsapp.mode = 'Supervised'
  whatsapp.step = 1
  whatsapp.messages = [demoMessage('C2', 1, 'Counterpart', 'This is +91 90000 11111. I am based in Dubai. The listing is at primeoffers-store.test.', '08')]
  whatsapp.indicators = [
    makeIndicator(whatsapp.messages[0], 'Phone', '+91 90000 11111'),
    makeIndicator(whatsapp.messages[0], 'Location', 'Dubai', 'Unverified claim'),
    makeIndicator(whatsapp.messages[0], 'Website', 'primeoffers-store.test'),
  ]
  instagram.status = 'Paused'
  instagram.step = 1
  instagram.messages = [demoMessage('C3', 1, 'Counterpart', 'The task reward scheme uses tradepro88@ybl.', '10')]
  instagram.indicators = [makeIndicator(instagram.messages[0], 'UPI ID', 'tradepro88@ybl')]
  storefront.status = 'Completed'
  storefront.messages = [demoMessage('C4', 1, 'Counterpart', 'Store contact record: Demo Seller, support@example.test, seller @demo_store, listing on primeoffers-store.test.', '11')]
  storefront.indicators = [
    makeIndicator(storefront.messages[0], 'Name', 'Demo Seller', 'Unverified claim'),
    makeIndicator(storefront.messages[0], 'Email', 'support@example.test'),
    makeIndicator(storefront.messages[0], 'Username', '@demo_store'),
    makeIndicator(storefront.messages[0], 'Website', 'primeoffers-store.test'),
  ]
  captcha.status = 'Failed'
  captcha.flags = ['CAPTCHA encountered. Simulated browser stopped.']
  const archived = makeThread(older.leads[0], older.id, 'C7')
  archived.status = 'Completed'
  archived.messages = [demoMessage('C7', 1, 'Counterpart', 'Archived vendor reference: T-DEMO-WALLET-000000000000000001.', '03')]
  archived.indicators = [makeIndicator(archived.messages[0], 'Wallet', 'T-DEMO-WALLET-000000000000000001')]
  return addDemoCoverage({
    cases: [caseFile, secondary, older],
    threads: [...threads, makeThread(secondary.leads[0], secondary.id, 'C6'), archived],
    associations: [
      { id: 'M-001', caseId: caseFile.id, threadIds: ['C1', 'C2'], label: 'Shared phone number', value: '+91 90000 11111', tier: 'Exact', sources: ['C1-MSG-3', 'C2-MSG-1'], decision: 'Pending' },
      { id: 'M-002', caseId: caseFile.id, threadIds: ['C1', 'C3'], label: 'Shared payment identifier', value: 'tradepro88@ybl', tier: 'Exact', sources: ['C1-MSG-3', 'C3-MSG-1'], decision: 'Pending' },
      { id: 'M-003', caseId: caseFile.id, threadIds: ['C2', 'C4'], label: 'Related storefront reference', value: 'primeoffers-store.test', tier: 'Probable', sources: ['C2-MSG-1', 'C4-MSG-1'], decision: 'Pending' },
    ],
    events: [
      { id: 'demo-5', at: demoDate('12'), actor: 'System', label: 'Simulated browser stopped', detail: 'CAPTCHA encountered on megadeal-bazaar.test', caseId: caseFile.id, threadId: 'C5', kind: 'Alert' },
      { id: 'demo-4', at: demoDate('10'), actor: 'Correlation agent', label: 'Shared identifier detected', detail: 'Telegram and WhatsApp share an exact phone number', caseId: caseFile.id, threadId: 'C1', kind: 'Agent' },
      { id: 'demo-3', at: demoDate('08'), actor: 'Extraction agent', label: 'Indicators extracted', detail: 'Phone number, claimed location and website', caseId: caseFile.id, threadId: 'C2', kind: 'Agent' },
      { id: 'demo-2', at: demoDate('06'), actor: 'Conversation agent', label: 'Simulated message received', detail: '@profit_guru_official · Telegram', caseId: caseFile.id, threadId: 'C1', kind: 'Agent' },
      { id: 'demo-1', at: demoDate('02'), actor: 'Insp. Demo', label: 'Engagement scope approved', detail: caseFile.ref, caseId: caseFile.id, kind: 'Approval' },
    ],
    exports: [], paused: false, allowDownloads: true, fraudReviews: {},
  })
}
