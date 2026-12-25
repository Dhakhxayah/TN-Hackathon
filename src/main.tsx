import { useEffect, useReducer, useRef, useState } from 'react'
import { createRoot } from 'react-dom/client'
import { Activity, Bell, Bot, ChevronDown, ChevronRight, CircleCheck, FileText, Fingerprint, FlaskConical, FolderOpen, GitFork, LayoutDashboard, LockKeyhole, Menu, MessageSquare, Network, PanelLeftClose, Pause, Play, PlugZap, Search, Shield, ShieldAlert, Target, X } from 'lucide-react'
import Dashboard from './Dashboard'
import LiveDemo from './LiveDemo'
import { Approval, Approvals, CaseWorkspace, Conversation, Inbox, Wizard } from './Operations'
import { Evidence, Graph, Indicators, Profiles, Reports } from './Intelligence'
import { Audit, Capabilities, Integrations, Policy, Security, TestLab, WebSession } from './Support'
import SourceDrawer from './SourceDrawer'
import { roles, type Role } from './model'
import { isInvestigator, loadState, reducer, saveState } from './store'
import { Empty, Modal, Workspace } from './ui'
import './styles.css'

const navigation = [
  { section: 'WORKSPACE', links: [
    { id: 'dashboard', label: 'Command Center', icon: LayoutDashboard },
    { id: 'cases', label: 'Cases', icon: FolderOpen },
    { id: 'inbox', label: 'Unified Inbox', icon: MessageSquare },
    { id: 'approvals', label: 'Approvals & Alerts', icon: ShieldAlert },
  ] },
  { section: 'INTELLIGENCE', links: [
    { id: 'indicators', label: 'Indicators', icon: Fingerprint },
    { id: 'graph', label: 'Intelligence Graph', icon: GitFork },
    { id: 'fraud', label: 'Fraud Analysis', icon: Target },
    { id: 'profiles', label: 'Account Profiles', icon: Network },
    { id: 'evidence', label: 'Evidence Vault', icon: LockKeyhole },
    { id: 'reports', label: 'Reports & Exports', icon: FileText },
  ] },
  { section: 'SYSTEM', links: [
    { id: 'integrations', label: 'Integrations', icon: PlugZap },
    { id: 'agents', label: 'Agent Activity', icon: Bot },
    { id: 'audit', label: 'Audit Log', icon: Activity },
    { id: 'policy', label: 'Policy & Guardrails', icon: Shield },
    { id: 'capabilities', label: 'Capability Matrix', icon: LayoutDashboard },
    { id: 'security', label: 'Security & Privacy', icon: LockKeyhole },
    { id: 'lab', label: 'Test Lab', icon: FlaskConical },
  ] },
]
const allLinks = navigation.flatMap(group => group.links)
const readRoute = () => location.hash.replace(/^#\/?/, '') || 'dashboard'

function App() {
  const [state, dispatch] = useReducer(reducer, undefined, loadState)
  const [route, setRoute] = useState(readRoute)
  const [caseId, setCaseId] = useState('demo-case')
  const [role, setRole] = useState<Role>('Investigator')
  const [source, setSource] = useState<{ ids: string[]; title?: string } | null>(null)
  const [searching, setSearching] = useState(false)
  const [query, setQuery] = useState('')
  const [toast, setToast] = useState('')
  const [sidebar, setSidebar] = useState(false)
  const pageContent = useRef<HTMLElement>(null)
  const [page, queryString = ''] = route.split('?')
  const [section, encodedId] = page.split('/')
  let id = encodedId
  try { id = encodedId ? decodeURIComponent(encodedId) : '' } catch { id = '' }
  const threadId = section === 'evidence' || section === 'reports' ? new URLSearchParams(queryString).get('thread') ?? undefined : undefined
  const linkedCase = threadId ? state.threads.find(item => item.id === threadId)?.caseId : undefined
  const routeCase = section === 'conversation' || section === 'web' ? state.threads.find(item => item.id === id)?.caseId :
    section === 'approval' || section === 'case' ? state.cases.find(item => item.id === id)?.id : linkedCase
  const caseFile = state.cases.find(item => item.id === (routeCase ?? caseId)) ?? state.cases[0]
  const pending = caseFile.approval === 'Awaiting approval'
  const navSection = section === 'conversation' ? 'inbox' : section === 'case' ? 'cases' : section === 'approval' ? 'approvals' : section === 'web' ? 'integrations' : section
  const navLabel = allLinks.find(link => link.id === navSection)?.label ?? 'Workspace'

  useEffect(() => {
    const change = () => {
      setRoute(readRoute())
      pageContent.current?.scrollTo(0, 0)
    }
    window.addEventListener('hashchange', change)
    return () => window.removeEventListener('hashchange', change)
  }, [])
  useEffect(() => {
    if (routeCase) setCaseId(routeCase)
  }, [routeCase])
  useEffect(() => { saveState(state) }, [state])
  useEffect(() => {
    if (!toast) return
    const timer = window.setTimeout(() => setToast(''), 3300)
    return () => window.clearTimeout(timer)
  }, [toast])
  useEffect(() => {
    const keypress = (event: KeyboardEvent) => {
      if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === 'k') {
        event.preventDefault(); setSearching(true)
      }
      if (event.key === 'Escape') { setSearching(false); setSource(null); setSidebar(false) }
    }
    window.addEventListener('keydown', keypress)
    return () => window.removeEventListener('keydown', keypress)
  }, [])
  useEffect(() => {
    if (state.paused) return
    const scheduled = state.threads.filter(thread => thread.status === 'Active' && thread.sendAt)
    if (!scheduled.length) return
    const timers = scheduled.map(thread => window.setTimeout(() => {
      dispatch({ type: 'send', role: 'Investigator', threadId: thread.id, automatic: true })
    }, Math.max(0, thread.sendAt! - Date.now())))
    return () => timers.forEach(timer => window.clearTimeout(timer))
  }, [state.paused, state.threads])

  function go(next: string) {
    if (next !== readRoute()) location.hash = `/${next}`
    setSidebar(false); setSearching(false); setSource(null)
  }
  function selectCase(next: string) {
    setCaseId(next)
    pageContent.current?.scrollTo(0, 0)
    if (section === 'case' || section === 'conversation' || section === 'approval' || section === 'web') go(navSection)
    else if (threadId) go(section)
  }
  const normalized = query.trim().toLowerCase()
  const searchResults: { label: string; meta: string; route: string; ids?: string[] }[] = [
    ...allLinks.filter(link => link.label.toLowerCase().includes(normalized)).map(link => ({ label: link.label, meta: 'Screen', route: link.id })),
    ...(normalized ? state.threads.filter(thread => thread.caseId === caseFile.id).flatMap(thread => [
      ...(thread.counterpart.toLowerCase().includes(normalized) ? [{ label: thread.counterpart, meta: thread.platform, route: `conversation/${thread.id}` }] : []),
      ...thread.indicators.filter(item => item.value.toLowerCase().includes(normalized)).map(item => ({ label: item.value, meta: `${thread.platform} · ${item.type}`, route: `conversation/${thread.id}`, ids: item.sources })),
      ...thread.messages.filter(item => item.body.toLowerCase().includes(normalized) || item.id.toLowerCase().includes(normalized)).map(item => ({ label: item.body, meta: item.id, route: `conversation/${thread.id}`, ids: [item.id] })),
    ]) : []),
  ].slice(0, 14)

  function render() {
    switch (section) {
      case 'dashboard': return <Dashboard />
      case 'cases': return id === 'new' ? <Wizard /> : <CaseWorkspace id={caseFile.id} />
      case 'case': return <CaseWorkspace id={id} />
      case 'inbox': return <Inbox key={route} search={queryString} />
      case 'conversation': return <Conversation key={id} id={id} />
      case 'approval': return <Approval key={id} id={id} />
      case 'approvals': return <Approvals />
      case 'indicators': return <Indicators key={caseFile.id} />
      case 'graph': return <Graph key={caseFile.id} />
      case 'evidence': return <Evidence key={`${caseFile.id}/${route}`} threadId={threadId} />
      case 'reports': return <Reports key={`${caseFile.id}/${route}`} threadId={threadId} guided={new URLSearchParams(queryString).get('demo') === 'clue'} />
      case 'profiles': return <Profiles key={`profiles-${caseFile.id}`} />
      case 'fraud': return <Profiles key={`fraud-${caseFile.id}`} fraud />
      case 'integrations': return <Integrations key={id} id={id} />
      case 'capabilities': return <Capabilities />
      case 'agents': return <Audit key="agents" agents />
      case 'audit': return <Audit key="audit" />
      case 'policy': return <Policy />
      case 'security': return <Security />
      case 'web': return <WebSession key={id} id={id} />
      case 'lab': return <TestLab />
      default: return <Empty title="Page unavailable" description="Choose a screen from the workspace navigation." />
    }
  }

  return <Workspace.Provider value={{ state, dispatch, role, caseFile, setCase: selectCase, go, source: (ids, title) => setSource({ ids, title }), notify: setToast }}>
    <div className="app-shell">
      {sidebar && <button className="mobile-backdrop" aria-label="Close navigation" onClick={() => setSidebar(false)} />}
      <aside className={`sidebar ${sidebar ? 'open' : ''}`}>
        <button className="brand" onClick={() => go('dashboard')}><span><strong>CASE TRACE</strong><small>TN CYBER CRIME WING</small></span></button>
        <div className="sidebar-nav">{navigation.map(group => <div className="nav-group" key={group.section}><div className="nav-label">{group.section}</div>{group.links.map(({ id, label, icon: Icon }) => <button key={id} className={`nav-link ${navSection === id ? 'active' : ''}`} aria-current={navSection === id ? 'page' : undefined} onClick={() => go(id)}><Icon size={17} /><span>{label}</span>{id === 'approvals' && pending && <small className="nav-count">1</small>}</button>)}</div>)}</div>
        <div className="sidebar-foot"><div className="avatar">{role === 'Investigator' ? 'ID' : 'AD'}</div><div><strong>{role === 'Investigator' ? 'Insp. Demo' : 'Admin Demo'}</strong><label className="role-select"><select aria-label="Workspace role" value={role} onChange={event => setRole(event.target.value as Role)}>{roles.map(option => <option key={option}>{option}</option>)}</select><ChevronDown size={13} /></label></div><button className="icon-btn mobile-close" aria-label="Close navigation" onClick={() => setSidebar(false)}><PanelLeftClose size={18} /></button></div>
      </aside>
      <div className="app-main">
        <header className="topbar"><div className="top-location"><button className="icon-btn mobile-menu" onClick={() => setSidebar(true)} aria-label="Open navigation"><Menu size={21} /></button><span className="top-workspace">Workspace</span><ChevronRight className="top-chevron" size={14} /><strong>{navLabel}</strong></div>
          <div className="top-actions"><label className="top-case" title={caseFile.ref}><FolderOpen size={15} /><select aria-label="Active case" value={caseFile.id} onChange={event => selectCase(event.target.value)}>{state.cases.map(item => <option key={item.id} value={item.id}>{item.ref}</option>)}</select><ChevronDown size={13} /></label>
          <button className="top-search" onClick={() => { setQuery(''); setSearching(true) }}><Search size={17} /><span>Search workspace</span><kbd>⌘ K</kbd></button>
          <button className="icon-btn alerts-btn" aria-label="Approvals and alerts" onClick={() => go('approvals')}><Bell size={19} />{pending && <i />}</button>
          <button className={`btn global-pause ${state.paused ? 'paused' : ''}`} aria-label={state.paused ? 'Clear AI pause' : 'Pause all AI'} disabled={!isInvestigator(role)} onClick={() => dispatch({ type: 'global', role })}>{state.paused ? <Play size={15} /> : <Pause size={16} />}<span>{state.paused ? 'Clear AI pause' : 'Pause all AI'}</span></button></div>
        </header>
        <div className="mode-bar"><span className="mode-symbol"><FlaskConical size={14} /></span><strong>POC mode: simulated data</strong><span className="mode-detail">All platform activity uses fictional records.</span><span className="mode-live"><i />Simulation environment</span></div>
        {state.paused && <div className="global-banner" role="status"><Pause size={15} />AI paused globally. Individual conversations remain paused after clearing.</div>}
        <main id="main-content" className="page-scroll" ref={pageContent} tabIndex={0}>
          <div className="main-content" key={role}>{render()}</div>
        </main>
      </div>
    </div>
    {searching && <Modal title="Search workspace" close={() => setSearching(false)}><form onSubmit={event => { event.preventDefault(); const first = searchResults[0]; if (first) go(first.route) }}><input className="search-input" autoFocus aria-label="Search workspace" placeholder="Search screens, cases, accounts, messages or identifiers…" value={query} onChange={event => setQuery(event.target.value)} /></form><div className="search-results">{searchResults.length ? searchResults.map((result, index) => <button className="search-result" key={index} onClick={() => { go(result.route); if ('ids' in result && result.ids) setSource({ ids: result.ids }) }}><strong>{result.label}</strong><span>{result.meta}</span><ChevronRight size={15} /></button>) : <Empty title="No matching results" />}</div></Modal>}
    {source && <SourceDrawer key={caseFile.id} ids={source.ids} title={source.title} close={() => setSource(null)} />}
    {toast && <div className="toast" role="status"><CircleCheck size={19} />{toast}<button className="icon-btn" aria-label="Dismiss notification" onClick={() => setToast('')}><X size={16} /></button></div>}
  </Workspace.Provider>
}

const params = new URLSearchParams(location.search)
const live = params.has('live') || params.has('sender')
createRoot(document.getElementById('root')!).render(live ? <LiveDemo sender={params.has('sender')} /> : <App />)
