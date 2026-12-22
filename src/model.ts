export const platforms = {
  Telegram: { mark: 'TG', color: 'sky', state: 'Connected', note: 'Inbound-first bot account', accounts: 1 },
  WhatsApp: { mark: 'WA', color: 'green', state: 'Connected', note: 'Simulated test number · reply window applies', accounts: 1 },
  Instagram: { mark: 'IG', color: 'pink', state: 'Restricted', note: 'Replies restricted to the permitted window', accounts: 1 },
  Messenger: { mark: 'ME', color: 'blue', state: 'Pending approval', note: 'App review pending', accounts: 0 },
  X: { mark: 'X', color: 'muted', state: 'Error', note: 'Direct messaging permission unavailable', accounts: 0 },
  'E-commerce': { mark: 'EC', color: 'amber', state: 'Connected', note: 'Fictional storefronts · simulated browser', accounts: 2 },
} as const

export type Platform = keyof typeof platforms
export type Verification = 'Pending' | 'Accepted' | 'Rejected'
export type Mode = 'Suggest' | 'Supervised' | 'Autonomous'
export type Status = 'Awaiting approval' | 'Active' | 'Paused' | 'Manual' | 'Completed' | 'Failed'
export type Role = 'Investigator' | 'Supervisor' | 'Analyst' | 'Admin / Auditor'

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
  author: 'Counterpart' | 'AI agent' | 'Investigator'
  body: string
  at: string
  delivery: 'Received' | 'Delivered' | 'Failed'
}

export interface Indicator {
  id: string
  type: string
  value: string
  classification: 'Observed identifier' | 'Unverified claim' | 'AI inference'
  review: Verification
  sources: string[]
  note?: string
}

export interface Thread {
  id: string
  caseId: string
  platform: Platform
  counterpart: string
  account: string
  contact: Lead['contact']
  status: Status
  mode: Mode
  messages: Message[]
  indicators: Indicator[]
  step: number
  draft?: string
  sendAt?: number
  flags: string[]
  annotations: string[]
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
  kind: 'Control' | 'Agent' | 'Evidence' | 'Approval' | 'Alert'
}

export interface ExportItem {
  id: string
  caseId: string
  name: string
  hash: string
  at: string
  size: number
}

export interface AppState {
  cases: CaseFile[]
  threads: Thread[]
  associations: Association[]
  events: Event[]
  exports: ExportItem[]
  paused: boolean
  fraudReviews: Record<string, Verification>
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

export function makeThread(lead: Lead, caseId: string, id = uid()): Thread {
  return {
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
  return {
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
    exports: [], paused: false, fraudReviews: {},
  }
}
