import { useEffect, useState } from 'react'
import { ArrowUpRight, Send, X } from 'lucide-react'
import { Approval, Conversation, Inbox } from './Operations'
import { Evidence, Graph, Indicators, Profiles, Reports } from './Intelligence'
import { Audit } from './Support'
import SourceDrawer from './SourceDrawer'
import { SignIn, Administration, type Permissions } from './LiveAccess'
import { liveRequest } from './liveApi'
import { formatTime, isLocalChannel, leadKey, simulatedMessenger, uid } from './model'
import type { AppState, Role, Thread } from './model'
import type { Action } from './store'
import { Badge, Modal, PageHead, Panel, Workspace } from './ui'

const pages = [
  ['approval', 'Engagement approval'], ['inbox', 'Unified Inbox'], ['indicators', 'Indicators'],
  ['profiles', 'Account profiles'], ['graph', 'Intelligence Graph'], ['evidence', 'Evidence Vault'], ['reports', 'Reports & Exports'], ['audit', 'Audit Log'],
]

async function submit(caseId: string, action: Action | { type: 'new-case' }) {
  const payload = action.type === 'scope' ? {
    ...action, scope: { ...action.scope, leads: action.scope.leads.map(leadKey) },
  } : action
  await liveRequest('actions', { caseId, action: payload })
}

type Session = { setup: boolean; role?: Role }
type Snapshot = AppState | Permissions | { denied: true }

export default function LiveDemo({ sender }: { sender: boolean }) {
  const [session, setSession] = useState<Session>()
  const [snapshot, setSnapshot] = useState<Snapshot>()
  const [connected, setConnected] = useState(false)
  const [error, setError] = useState('')
  useEffect(() => {
    let active = true
    let stream: EventSource | undefined
    async function connect() {
      try {
        const response = await fetch('/api/live/session', { cache: 'no-store' })
        if (!response.ok) throw new Error('Session unavailable')
        const current: Session = await response.json()
        if (!active) return
        setSession(current)
        setSnapshot(undefined)
        setError('')
        if (!current.role) return
        stream = new EventSource('/api/live/events')
        stream.onmessage = event => {
          setSnapshot(JSON.parse(event.data))
          setConnected(true)
        }
        stream.onerror = () => {
          setConnected(false)
          stream?.close()
          setSnapshot(undefined)
          if (active) window.setTimeout(() => { if (active) connect() }, 1000)
        }
      } catch {
        if (active) setError('Start the local server with npm run dev or npm run preview, then reload.')
      }
    }
    connect()
    return () => { active = false; stream?.close() }
  }, [])

  if (session && !session.role) return <SignIn setup={session.setup} onSuccess={() => location.reload()} />
  if (!snapshot) return <main className="main-content">
    <PageHead title="CASE TRACE" description={error || 'Connecting to the local demo server…'} />
    <a className="btn" href="./">Return to simulations</a>
  </main>

  const ref = 'cases' in snapshot ? snapshot.cases[0].ref : 'ref' in snapshot ? snapshot.ref : ''
  return <div className="live-shell">
    <header className="topbar">
      <strong>CASE TRACE</strong>
      <div className="action-group">
        <code>{ref}</code>
        <Badge>{session?.role ?? ''}</Badge>
        <Badge dot>{connected ? 'Connected' : 'Reconnecting'}</Badge>
        {'cases' in snapshot && <a className="btn" href={sender ? '?live' : '?sender'} target="_blank" rel="noreferrer">
          {sender ? 'Investigator' : 'Open Test Sender'}<ArrowUpRight size={15} />
        </a>}
        <button className="btn" onClick={async () => {
          try { await liveRequest('logout', {}); location.reload() }
          catch (error) { setError(String(error)) }
        }}>Sign out</button>
      </div>
    </header>
    <div className="mode-bar"><strong>{sender ? 'Local test conversations' : 'Authorized test environment'}</strong>
      <span>Fictional data only · {'cases' in snapshot && snapshot.ollamaModel ? snapshot.ollamaModel : 'Local classifier for Test Sender'}</span>
    </div>
    <main className="main-content">
      {error && <p role="alert" className="form-error">{error}</p>}
      {'denied' in snapshot ? <PageHead title="Case access revoked" description="An administrator can restore your access." />
        : 'cases' in snapshot ? sender
          ? <TestSender key={snapshot.cases[0].id + snapshot.cases[0].scopeRevision} state={snapshot} connected={connected} />
          : <Investigator key={snapshot.cases[0].id} state={snapshot} connected={connected} />
        : <Administration permissions={snapshot} />}
    </main>
  </div>
}

function Investigator({ state, connected }: { state: AppState; connected: boolean }) {
  const caseFile = state.cases[0]
  const [route, setRoute] = useState(location.hash.slice(2))
  const [source, setSource] = useState<{ ids: string[]; title?: string }>()
  const [error, setError] = useState('')
  const [restart, setRestart] = useState(false)
  const [clock, setClock] = useState(Date.now())
  const expiry = caseFile.approvedAt ? Date.parse(caseFile.approvedAt) + caseFile.maxHours * 3600000 : undefined
  useEffect(() => {
    if (!expiry) return
    setClock(Date.now())
    const timer = window.setTimeout(() => setClock(Date.now()), Math.max(0, expiry - Date.now()))
    return () => window.clearTimeout(timer)
  }, [expiry])
  const [page, query] = route.split('?')
  const [section, id] = page.split('/')
  const current = section === 'conversation' ? 'inbox' : section || (caseFile.approval === 'Approved' ? 'inbox' : 'approval')
  const threadId = new URLSearchParams(query).get('thread') ?? undefined
  useEffect(() => {
    const change = () => {
      setRoute(location.hash.slice(2))
      setSource(undefined)
      setError('')
      window.scrollTo(0, 0)
    }
    window.addEventListener('hashchange', change)
    return () => window.removeEventListener('hashchange', change)
  }, [])
  function go(target: string) {
    location.hash = '/' + target
    setSource(undefined)
  }
  function dispatch(action: Action) {
    setError('')
    submit(caseFile.id, action).then(() => {
      if (action.type === 'approval' && action.decision === 'Approved') go('inbox')
    }).catch(error => setError(error.message))
  }
  const views: Record<string, React.ReactNode> = {
    approval: <Approval key={caseFile.scopeRevision} id={caseFile.id} />, profiles: <Profiles />,
    inbox: section === 'conversation' ? <Conversation key={id} id={id} /> : <Inbox search="" />,
    indicators: <Indicators />, graph: <Graph />, evidence: <Evidence threadId={threadId} />,
    reports: <Reports threadId={threadId} />, audit: <Audit />,
  }
  return <Workspace.Provider value={{
    state, caseFile, role: 'Investigator', dispatch, go, setCase: () => {},
    source: (ids, title) => setSource({ ids, title }), notify: message => setError(message),
  }}>
    <nav className="live-nav" aria-label="Investigation">
      {pages.map(([key, label]) => <button key={key} className="btn" aria-current={current === key ? 'page' : undefined}
        onClick={() => go(key)}>{label}</button>)}
      <button className="btn" onClick={() => setRestart(true)}>New demo case</button>
      <a className="btn" href="./">Simulations</a>
    </nav>
    {error && <div className="notice" role="status">{error}<button aria-label="Dismiss" onClick={() => setError('')}><X size={16} /></button></div>}
    {!connected && <p className="notice warning">Reconnecting. Check the local server before submitting changes.</p>}
    {expiry && clock >= expiry && <div className="notice warning">Approval expired. Submit the scope for fresh approval before continuing.
      <button className="btn" onClick={() => go('approval')}>Review scope</button>
    </div>}
    {views[current] ?? <Approval id={caseFile.id} />}
    {source && <SourceDrawer {...source} close={() => setSource(undefined)} />}
    {restart && <Modal title="Start a new demo case?" close={() => setRestart(false)}>
      <div className="stack">
        <p>The server will archive this case and open a fresh case for approval in both windows.</p>
        <button className="btn primary" disabled={!connected} onClick={async () => {
          setRestart(false)
          try {
            await submit(caseFile.id, { type: 'new-case' })
            go('approval')
          } catch (error) { setError(String(error)) }
        }}>Start new case</button>
      </div>
    </Modal>}
  </Workspace.Provider>
}

function TestSender({ state, connected }: { state: AppState; connected: boolean }) {
  const choices = state.threads.filter(item => isLocalChannel(item.platform) && item.status !== 'Out of scope')
  const [threadId, setThreadId] = useState(choices[0]?.id)
  const [body, setBody] = useState('')
  const [requestId, setRequestId] = useState(uid)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const thread = choices.find(item => item.id === threadId)
  if (!thread) return <PageHead title="Test Sender" description="No local test conversation is included in this scope." />
  const simulated = thread.platform === simulatedMessenger
  const caseFile = state.cases[0]
  const expired = caseFile.approvedAt && Date.now() >= Date.parse(caseFile.approvedAt) + caseFile.maxHours * 3600000
  const blocked = !connected ? 'Waiting for the local server.'
    : caseFile.approval !== 'Approved' ? 'Waiting for investigator approval.'
    : thread.status !== 'Active' ? 'Conversation is ' + thread.status.toLowerCase() + '.'
    : expired || thread.messages.length >= caseFile.maxMessages ? 'Case limit reached.'
    : thread.draft ? 'Waiting for the investigator to send or cancel the suggested reply.' : ''
  function changeBody(value: string) {
    setBody(value)
    setRequestId(uid())
    setError('')
  }
  async function send(event: React.FormEvent) {
    event.preventDefault()
    if (busy || blocked || !body.trim()) return
    setBusy(true)
    try {
      await submit(caseFile.id, { type: 'receive', role: 'Investigator', threadId: threadId!, body, requestId })
      changeBody('')
    } catch (error) { setError(String(error)) }
    finally { setBusy(false) }
  }
  return <>
    <PageHead title="Test Sender" description="Send a fictional message and watch the reply arrive here." />
    <div className="dashboard-row">
      <Panel title="Incoming message" action={<Badge dot>{thread.status}</Badge>}>
        <form className="panel-body stack" onSubmit={send}>
          <label className="field">Test conversation
            <select disabled={busy} value={threadId} onChange={event => { setThreadId(event.target.value); changeBody('') }}>
              {choices.map(item => <option key={item.id} value={item.id}>{item.platform === simulatedMessenger ? item.platform + ' · ' : ''}{item.counterpart}</option>)}
            </select>
          </label>
          <label className="field">Fictional message
            <textarea required maxLength={1000} rows={5} disabled={busy} value={body} onChange={event => changeBody(event.target.value)} />
          </label>
          <div className="action-group">
            {simulated && <button type="button" className="btn" disabled={busy} onClick={() => changeBody('The delivery policy changed. Contact demo@example.test.')}>Sample delivery change</button>}
            <button type="button" className="btn" disabled={busy} onClick={() => changeBody('The listing shows tradepro88@ybl and +91 90000 11111.')}>Sample contact</button>
            <button type="button" className="btn" disabled={busy} onClick={() => changeBody('The offer also lists T-DEMO-WALLET-502.')}>Sample wallet</button>
          </div>
          {blocked && <p className="notice" role="status">{blocked}</p>}
          {error && <p className="form-error" role="alert">{error}</p>}
          <button className="btn primary" disabled={busy || !!blocked || !body.trim()}><Send size={16} />Send message</button>
        </form>
      </Panel>
      <Panel title={simulated ? simulatedMessenger + ' · ' + thread.counterpart : thread.counterpart}>
        <div className="messages" aria-live="polite">
          {!thread.messages.length && <p className="dim">Messages and replies will appear here.</p>}
          {thread.messages.map(message => <SenderMessage key={message.id} message={message} />)}
        </div>
      </Panel>
    </div>
  </>
}

function SenderMessage({ message }: { message: Thread['messages'][number] }) {
  return <article className={message.author === 'Counterpart' ? 'message outgoing' : 'message'}>
    <div className="message-meta"><strong>{message.author === 'Counterpart' ? 'Test Sender' : message.author}</strong><span>{formatTime(message.at)}</span></div>
    <div className="message-bubble">{message.body}</div>
  </article>
}
