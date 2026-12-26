import ConsolidatedRecord from './ConsolidatedRecord'
import { cloneElement, isValidElement, useEffect, useId, useState } from 'react'
import type { ReactNode } from 'react'
import { ArrowLeft, ArrowRight, Bot, Check, ChevronRight, CircleAlert, FileDown, Flag, Hand, Layers, ListChecks, Pause, Play, Plus, Send, ShieldCheck, Square, Trash2 } from 'lucide-react'
import { accountFor, approvalExpired, blankCase, categories, connectionStatus, conversationStatus, formatDate, formatTime, initialLead, isLocalChannel, leadKey, platforms, simulatedMessenger } from './model'
import type { CaseFile, Lead, Message, Mode, Thread } from './model'
import { nextFocus } from './profile'
import { liveRequest } from './liveApi'
import { isInvestigator } from './store'
import { Badge, ButtonLink, Empty, EventList, Modal, PageHead, Panel, PlatformIcon, SourceButton, useWorkspace } from './ui'

const steps = ['Case basics', 'Counterpart leads', 'Background', 'Accounts and scope', 'Objective and limits', 'Review']
const eligible = (Object.keys(platforms) as (keyof typeof platforms)[]).filter(platform => platforms[platform].accounts > 0)

function Field({ label, children, wide = false }: { label: string; children: ReactNode; wide?: boolean }) {
  const id = useId()
  return <label className={`field ${wide ? 'wide' : ''}`}><span id={id}>{label}</span>{isValidElement<{ 'aria-labelledby': string }>(children) ? cloneElement(children, { 'aria-labelledby': id }) : children}</label>
}

export function Wizard() {
  const { state, role, dispatch, setCase, go } = useWorkspace()
  const [form, setForm] = useState(blankCase)
  const [step, setStep] = useState(0)
  const [error, setError] = useState('')
  const change = <Key extends keyof CaseFile,>(key: Key, value: CaseFile[Key]) => setForm(current => ({ ...current, [key]: value }))
  const updateLead = (index: number, patch: Partial<Lead>) => change('leads', form.leads.map((lead, i) => i === index ? { ...lead, ...patch } : lead))
  function advance(event: React.FormEvent) {
    event.preventDefault()
    if (!isInvestigator(role)) return
    setError('')
    if (step === 0 && state.cases.some(item => item.ref.toLowerCase() === form.ref.trim().toLowerCase())) {
      setError('This case reference already exists.')
      return
    }
    if (step < steps.length - 1) { setStep(step + 1); return }
    const caseFile = { ...form, ref: form.ref.trim(), objective: form.objective.trim(), leads: form.leads.map(lead => ({ ...lead, counterpart: lead.counterpart.trim(), account: lead.account.trim() })) }
    if (!caseFile.ref || !caseFile.objective || caseFile.leads.some(lead => !lead.counterpart || !lead.account)) { setError('Enter a case reference, lead, connected account and objective.'); return }
    dispatch({ type: 'create', caseFile, role })
    setCase(caseFile.id)
    go(caseFile.liveDemo ? 'approval' : `approval/${caseFile.id}`)
  }

  return <>
    <PageHead title="New case" description="Set up a fictional investigation and submit its engagement scope for review." parent={{ title: 'Cases', click: () => go('cases') }} />
    <div className="wizard-layout">
      <Panel className="step-list">{steps.map((title, index) => <button key={title} disabled={index > step} className={index === step ? 'current' : ''} onClick={() => { setStep(index); setError('') }}><span>{index < step ? <Check size={14} /> : index + 1}</span>{title}</button>)}</Panel>
      <Panel title={steps[step]} className="wizard-panel">
        <form onSubmit={advance}>
          <div className="form-grid">
            {step === 0 && <>
              <Field label="Case reference"><input required value={form.ref} onChange={event => change('ref', event.target.value)} placeholder="NCRP-DEMO-0003" /></Field>
              <Field label="Complaint date"><input type="date" required value={form.date} onChange={event => change('date', event.target.value)} /></Field>
              <Field label="Fraud category"><select value={form.category} onChange={event => change('category', event.target.value)}>{categories.map(item => <option key={item}>{item}</option>)}</select></Field>
              <Field label="Priority"><select value={form.priority} onChange={event => change('priority', event.target.value)}><option>High</option><option>Medium</option><option>Low</option></select></Field>
              <Field label="Lead investigator"><input required value={form.investigator} onChange={event => change('investigator', event.target.value)} /></Field>
              <Field label="Unit"><input required value={form.unit} onChange={event => change('unit', event.target.value)} /></Field>
            </>}
            {step === 1 && <>
              {form.leads.map((lead, index) => <div className="lead-fields form-grid wide" key={index}>
                <div className="lead-heading wide"><strong>Lead {index + 1}</strong>{form.leads.length > 1 && <button className="icon-btn" type="button" aria-label={`Remove lead ${index + 1}`} onClick={() => change('leads', form.leads.filter((_, i) => i !== index))}><Trash2 size={16} /></button>}</div>
                <Field label="Platform"><select value={lead.platform} onChange={event => { const platform = event.target.value as keyof typeof platforms; updateLead(index, { platform, account: accountFor(platform), contact: 'Inbound only' }) }}>{eligible.map(item => <option key={item}>{item}</option>)}</select></Field>
                <Field label="Handle or account identifier"><input required value={lead.counterpart} onChange={event => updateLead(index, { counterpart: event.target.value })} placeholder="@demo_account" /></Field>
                <Field label="Phone"><input type="tel" value={lead.phone} onChange={event => updateLead(index, { phone: event.target.value })} /></Field>
                <Field label="Website"><input value={lead.website} onChange={event => updateLead(index, { website: event.target.value })} /></Field>
                <Field label="Lead notes" wide><textarea rows={2} value={lead.notes} onChange={event => updateLead(index, { notes: event.target.value })} /></Field>
              </div>)}
              <button className="btn" type="button" onClick={() => change('leads', [...form.leads, initialLead()])}><Plus size={16} />Add lead</button>
            </>}
            {step === 2 && <>
              <Field label="Complaint background" wide><textarea rows={5} value={form.background} onChange={event => change('background', event.target.value)} /></Field>
              <Field label="Prior case references" wide><input value={form.references} onChange={event => change('references', event.target.value)} placeholder="Separate references with commas" /></Field>
              <Field label="Supporting attachments (simulated filenames)" wide><input type="file" multiple onChange={event => change('files', Array.from(event.target.files ?? [], item => item.name))} /></Field>
              {!!form.files.length && <p className="dim wide">{form.files.join(', ')}</p>}
            </>}
            {step === 3 && form.leads.map((lead, index) => <div className="lead-fields form-grid wide" key={index}>
              <div className="lead-heading wide"><PlatformIcon platform={lead.platform} small /><strong>{lead.counterpart}</strong><Badge>SIMULATED</Badge></div>
              <Field label="Engaging account"><select value={lead.account} onChange={event => updateLead(index, { account: event.target.value })}><option>{accountFor(lead.platform)}</option></select></Field>
              <Field label="Contact mode"><select value={lead.contact} onChange={event => updateLead(index, { contact: event.target.value as Lead['contact'] })}><option>Inbound only</option>{lead.platform === 'E-commerce' && <option>Initiate</option>}</select></Field>
            </div>)}
            {step === 4 && <>
              <Field label="Engagement objective" wide><input required value={form.objective} onChange={event => change('objective', event.target.value)} /></Field>
              <Field label="Permitted topics"><textarea rows={2} value={form.allowed} onChange={event => change('allowed', event.target.value)} /></Field>
              <Field label="Forbidden topics"><textarea rows={2} value={form.forbidden} onChange={event => change('forbidden', event.target.value)} /></Field>
              <Field label="Maximum messages"><input type="number" required min={1} max={100} value={form.maxMessages} onChange={event => change('maxMessages', Number(event.target.value))} /></Field>
              <Field label="Maximum duration (hours)"><input type="number" required min={1} max={72} value={form.maxHours} onChange={event => change('maxHours', Number(event.target.value))} /></Field>
              <Field label="Allowed domains"><input value={form.domains} onChange={event => change('domains', event.target.value)} /></Field>
              <Field label="Working hours"><input value={form.workingHours} onChange={event => change('workingHours', event.target.value)} /></Field>
              <Field label="Escalation triggers" wide><input value={form.triggers} onChange={event => change('triggers', event.target.value)} /></Field>
            </>}
            {step === 5 && <div className="wide"><ScopeSummary caseFile={form} showReference /><div className="notice"><ShieldCheck size={18} />The engagement stays awaiting approval until an investigator reviews its scope.</div></div>}
            {error && <p className="form-error wide" role="alert">{error}</p>}
          </div>
          <div className="form-actions"><button className="btn" type="button" onClick={() => step ? setStep(step - 1) : go('cases')}><ArrowLeft size={16} />{step ? 'Back' : 'Cancel'}</button><button className="btn primary" type="submit" disabled={!isInvestigator(role)}>{step === 5 ? 'Submit for approval' : 'Continue'}<ArrowRight size={16} /></button></div>
        </form>
      </Panel>
    </div>
  </>
}

function ScopeSummary({ caseFile, showReference = false }: { caseFile: CaseFile; showReference?: boolean }) {
  return <dl className="details">
    {caseFile.liveDemo && <div><dt>Complaint</dt><dd>{caseFile.complaintRef || caseFile.ref} · {formatDate(caseFile.date)}</dd></div>}
    {showReference && <div><dt>Case reference</dt><dd>{caseFile.ref}</dd></div>}<div><dt>Category</dt><dd>{caseFile.category}</dd></div>
    <div><dt>Investigator</dt><dd>{caseFile.investigator} · {caseFile.unit}</dd></div><div><dt>Objective</dt><dd>{caseFile.objective}</dd></div>
    <div><dt>Lead and account</dt><dd>{caseFile.leads.map(lead => <span className="line" key={leadKey(lead)}>{lead.counterpart} · {lead.platform} · {lead.account} · {lead.contact}{lead.website && ' · ' + lead.website}{caseFile.liveDemo && lead.notes && ' · ' + lead.notes}</span>)}</dd></div>
    <div><dt>Limits</dt><dd>{caseFile.maxMessages} messages · {caseFile.maxHours} hours</dd></div>
    {caseFile.allowed && <div><dt>Permitted topics</dt><dd>{caseFile.allowed}</dd></div>}{caseFile.forbidden && <div><dt>Forbidden topics</dt><dd>{caseFile.forbidden}</dd></div>}
    {caseFile.domains && <div><dt>Allowed domains</dt><dd>{caseFile.domains}</dd></div>}{caseFile.workingHours && <div><dt>Working hours</dt><dd>{caseFile.workingHours}</dd></div>}
    {caseFile.triggers && <div><dt>Escalation triggers</dt><dd>{caseFile.triggers}</dd></div>}{caseFile.background && <div><dt>Background</dt><dd>{caseFile.background}</dd></div>}
    {caseFile.references && <div><dt>Prior references</dt><dd>{caseFile.references}</dd></div>}{!!caseFile.files.length && <div><dt>Attachment names</dt><dd>{caseFile.files.join(', ')}</dd></div>}
  </dl>
}

export function CaseWorkspace({ id }: { id: string }) {
  const { state, go, dispatch, role } = useWorkspace()
  const item = state.cases.find(candidate => candidate.id === id)
  if (!item) return <Empty title="Case unavailable" />
  const threads = state.threads.filter(thread => thread.caseId === item.id)
  const related = [{ title: 'Indicators', path: 'indicators' }, { title: 'Intelligence graph', path: 'graph' }, { title: 'Fraud analysis', path: 'fraud' }, { title: 'Profiles', path: 'profiles' }, { title: 'Evidence', path: 'evidence' }, { title: 'Reports', path: 'reports' }]
  return <>
    <PageHead title="Case workspace" description={item.category} actions={<><button className="btn primary" disabled={!isInvestigator(role)} onClick={() => go('cases/new')}><Plus size={16} />New case</button><Badge dot>{item.approval}</Badge><button className="btn" disabled={!isInvestigator(role) || !threads.some(thread => thread.status === 'Active')} onClick={() => threads.filter(thread => thread.status === 'Active').forEach(thread => dispatch({ type: 'control', threadId: thread.id, control: 'Pause', role }))}><Pause size={16} />Pause case</button></>} />
    <div className="dashboard-row">
      <Panel title="Case overview" action={<ButtonLink onClick={() => go(`approval/${item.id}`)}>Engagement scope</ButtonLink>}><ScopeSummary caseFile={item} /><dl className="details"><div><dt>Priority</dt><dd>{item.priority}</dd></div><div><dt>Date</dt><dd>{formatDate(item.date)}</dd></div></dl></Panel>
      <Panel title="Conversations"><ThreadRows threads={threads} /></Panel>
    </div>
    <Panel title="Investigation records"><div className="case-links">{related.map(link => <button className="btn" key={link.path} onClick={() => go(link.path)}>{link.title}<ArrowUpRightIcon /></button>)}</div></Panel>
  </>
}

function ArrowUpRightIcon() { return <ChevronRight size={15} /> }

function LiveScope({ file, close }: { file: CaseFile; close: () => void }) {
  const { state, role, dispatch } = useWorkspace()
  const [form, setForm] = useState({ ...file, complaintRef: file.complaintRef ?? '' })
  const [selected, setSelected] = useState(file.leads.map(leadKey))
  const choices = (state.availableLeads ?? []).filter(lead =>
    !state.threads.some(thread => thread.status === 'Completed' && leadKey(thread) === leadKey(lead)))
  const leads = choices.filter(lead => selected.includes(leadKey(lead)))
  return <form className="form-grid" onSubmit={event => {
    event.preventDefault()
    dispatch({ type: 'scope', caseId: file.id, revision: file.scopeRevision, role, scope: { ...form, leads } })
    close()
  }}>
    <Field label="Complaint reference"><input maxLength={100} value={form.complaintRef} onChange={event => setForm({ ...form, complaintRef: event.target.value })} /></Field>
    <Field label="Complaint date"><input type="date" required value={form.date} onChange={event => setForm({ ...form, date: event.target.value })} /></Field>
    <Field label="Suspected category" wide><select value={form.category} onChange={event => setForm({ ...form, category: event.target.value })}>{categories.map(category => <option key={category}>{category}</option>)}</select></Field>
    <Field label="Background" wide><textarea rows={2} maxLength={1000} value={form.background} onChange={event => setForm({ ...form, background: event.target.value })} /></Field>
    <Field label="Previous complaints or intelligence references" wide><input maxLength={1000} value={form.references} onChange={event => setForm({ ...form, references: event.target.value })} /></Field>
    <fieldset className="wide stack"><legend>Authorized accounts and websites</legend>
      {choices.map(lead => <label className="toggle-label" key={leadKey(lead)}>
        <input type="checkbox" checked={selected.includes(leadKey(lead))} onChange={event =>
          setSelected(event.target.checked ? [...selected, leadKey(lead)] : selected.filter(key => key !== leadKey(lead)))} />
        {lead.platform} · {lead.counterpart} · {lead.account}{lead.website && ' · ' + lead.website}{lead.notes && ' · ' + lead.notes}
      </label>)}
    </fieldset>
    <Field label="Engagement objective" wide><textarea rows={3} required maxLength={1000} value={form.objective} onChange={event => setForm({ ...form, objective: event.target.value })} /></Field>
    <Field label="Messages per conversation"><input type="number" required min={2} max={100} value={form.maxMessages} onChange={event => setForm({ ...form, maxMessages: Number(event.target.value) })} /></Field>
    <Field label="Hours from approval"><input type="number" required min={1} max={24} value={form.maxHours} onChange={event => setForm({ ...form, maxHours: Number(event.target.value) })} /></Field>
    <p className="wide notice">Submitting pauses engagement until fresh approval. Existing messages count toward the new limit.</p>
    <button className="btn primary wide" disabled={!leads.length || !form.objective.trim()}>Submit for approval</button>
  </form>
}

export function Approval({ id }: { id: string }) {
  const { state, dispatch, go, role } = useWorkspace()
  const item = state.cases.find(candidate => candidate.id === id)
  const [mode, setMode] = useState<Mode>(item?.liveDemo ? 'Autonomous' : 'Suggest')
  const [reason, setReason] = useState('')
  const [objective, setObjective] = useState(item?.objective ?? '')
  const [editing, setEditing] = useState(false)
  if (!item) return <Empty title="Approval unavailable" />
  const threads = state.threads.filter(thread => thread.caseId === id && thread.status !== 'Out of scope' && thread.status !== 'Completed')
  const pending = item.approval === 'Awaiting approval'
  return <>
    <PageHead title="Engagement approval" parent={item.liveDemo ? undefined : { title: 'Approvals & alerts', click: () => go('approvals') }} actions={<Badge dot>{approvalExpired(item) ? 'Expired' : item.approval}</Badge>} />
    <div className="dashboard-row">
      <Panel title="Proposed scope" action={item.liveDemo && <button className="btn" onClick={() => setEditing(true)}>{pending ? 'Edit case and scope' : 'Request scope change'}</button>}><ScopeSummary caseFile={item} /></Panel>
      <Panel title="Authorization" description="Review permissions and autonomy before approving.">
        <div className="panel-body stack">
          <div className="notice"><ShieldCheck size={19} />{item.liveDemo ? 'Use consenting test accounts and fictional data. Autonomous mode uses Ollama when configured. External channels require Ollama for AI replies. Suggest mode waits for approval.' : 'Only fictional inputs and simulated accounts are available.'}</div>
          <div className="check-line"><Check size={17} />Accounts and contact modes recorded</div><div className="check-line"><Check size={17} />Original records are read-only</div>
          {pending && !isInvestigator(role) ? <p className="dim">An investigator must review and approve this engagement.</p> : pending ? <>
            <Field label="Autonomy mode"><select value={mode} onChange={event => setMode(event.target.value as Mode)}><option>Suggest</option>{!item.liveDemo && <option>Supervised</option>}<option>Autonomous</option></select></Field>
            <Field label="Decision notes (required for rejection)"><textarea rows={3} value={reason} onChange={event => setReason(event.target.value)} /></Field>
            <div className="action-group"><button className="btn danger" disabled={!reason.trim() || !isInvestigator(role)} onClick={() => dispatch({ type: 'approval', caseId: id, revision: item.scopeRevision, decision: 'Rejected', role, reason })}>Reject</button><button className="btn primary" disabled={!isInvestigator(role)} onClick={() => dispatch({ type: 'approval', caseId: id, revision: item.scopeRevision, decision: 'Approved', role, reason: reason.trim() || undefined, mode })}><Check size={16} />Approve engagement</button></div>
          </> : <>
            {item.approvedAt && <p className="dim">Approved {formatDate(item.approvedAt)} at {formatTime(item.approvedAt)}</p>}
            {threads[0] && item.approval === 'Approved' && <button className="btn primary" onClick={() => go(`conversation/${threads[0].id}`)}>Open conversation<ArrowRight size={16} /></button>}
            {!item.liveDemo && <button className="btn" disabled={!isInvestigator(role)} onClick={() => setEditing(true)}>Request scope change</button>}
          </>}
        </div>
      </Panel>
    </div>
    <Panel title="Approval history"><EventList events={state.events.filter(event => event.kind === 'Approval' && event.caseId === id)} /></Panel>
    {editing && item.liveDemo && <Modal title="Case details and engagement scope" close={() => setEditing(false)}><LiveScope file={item} close={() => setEditing(false)} /></Modal>}
    {editing && !item.liveDemo && <Modal title="Request scope change" close={() => setEditing(false)}><form className="stack" onSubmit={event => { event.preventDefault(); dispatch({ type: 'rescope', caseId: id, role, objective }); setEditing(false) }}>
      <Field label="Revised objective"><textarea required value={objective} onChange={event => setObjective(event.target.value)} /></Field><div className="notice"><CircleAlert size={17} />Submitting a revised objective pauses the engagement until it is approved again.</div>
      <button className="btn primary" disabled={!objective.trim() || objective.trim() === item.objective}>Submit for approval</button>
    </form></Modal>}
  </>
}

export function Approvals() {
  const { state, caseFile, go } = useWorkspace()
  const waiting = caseFile.approval === 'Awaiting approval'
  return <><PageHead title="Approvals & alerts" description="Review pending engagement scopes and operational alerts." />
    <Panel title="Pending approvals" action={<Badge>{waiting ? '1' : '0'}</Badge>}>{waiting ? <div className="attention-list"><button className="attention-item" onClick={() => go(caseFile.liveDemo ? 'approval' : `approval/${caseFile.id}`)}><span className="feature-icon amber"><ShieldCheck size={17} /></span><span className="attention-copy"><strong>{caseFile.category}</strong><small>{caseFile.investigator}</small></span><Badge>{caseFile.approval}</Badge><ChevronRight size={15} /></button></div> : <Empty title="No pending approvals" />}</Panel>
    <Panel title="Alerts"><EventList events={state.events.filter(item => item.kind === 'Alert' && (!item.caseId || item.caseId === caseFile.id))} /></Panel>
  </>
}

function ThreadRows({ threads }: { threads: Thread[] }) {
  const { go, caseFile, state } = useWorkspace()
  if (!threads.length) return <Empty title="No matching conversations" />
  return <div className="thread-list">{threads.map(thread => <button className="thread-row" key={thread.id} onClick={() => go(`conversation/${thread.id}`)}>
    <PlatformIcon platform={thread.platform} /><span className="attention-copy"><strong>{thread.counterpart}</strong><small>{thread.platform}</small></span>
    <span className="thread-preview">{thread.messages.at(-1)?.body ?? 'No messages recorded'}</span><Badge dot>{caseFile.liveDemo && thread.status === 'Active' ? conversationStatus(state, caseFile, thread) : thread.status}</Badge><ChevronRight size={16} className="dim" />
  </button>)}</div>
}

export function Inbox({ search }: { search: string }) {
  const { state, caseFile } = useWorkspace()
  const [status, setStatus] = useState(new URLSearchParams(search).get('status') ?? '')
  const [platform, setPlatform] = useState('')
  const [query, setQuery] = useState('')
  const threads = state.threads.filter(thread => thread.caseId === caseFile.id && (!status || (caseFile.liveDemo && thread.status === 'Active' ? conversationStatus(state, caseFile, thread) : thread.status) === status) && (!platform || thread.platform === platform) &&
    `${thread.counterpart} ${thread.messages.at(-1)?.body ?? ''}`.toLowerCase().includes(query.toLowerCase()))
  return <><PageHead title="Unified inbox" description={caseFile.liveDemo ? 'Choose a test conversation to review incoming messages and control replies.' : 'Review conversations and intervene in simulated engagements.'} />
    {caseFile.liveDemo && state.connectors && <Panel title="Test integrations"><div className="panel-body stack">
      {Object.entries(state.connectors).filter(([name]) => !state.threads.some(thread => thread.platform === name && name !== 'E-commerce')).map(([name, connection]) => <div key={name} className="inline-meta"><strong>{name}</strong><Badge>{connection.status}</Badge><span>{connection.detail}</span></div>)}
      {state.threads.some(item => item.platform === simulatedMessenger && item.status !== 'Out of scope') &&
        <div className="inline-meta"><strong>{simulatedMessenger}</strong><span>Local Test Sender</span></div>}
      {state.threads.filter(item => !isLocalChannel(item.platform) && item.platform !== 'E-commerce').map(item =>
        <div key={item.id} className="inline-meta"><strong>{item.platform} · {item.account}</strong><span>Tester {item.counterpart}</span>
          <Badge>{connectionStatus(state, item).status}</Badge>
          <span>{connectionStatus(state, item).detail}</span>
          <Badge>{approvalExpired(caseFile) && ['Active', 'Manual'].includes(item.status) ? 'Paused · approval expired' : item.status}</Badge>
          {state.events.some(event => event.threadId === item.id && event.label === 'Tester receipt confirmed') &&
            <Badge>Tester confirmed receipt</Badge>}
        </div>)}
    </div></Panel>}
    <Panel><div className="filters"><input aria-label="Search conversations" placeholder="Search conversations…" value={query} onChange={event => setQuery(event.target.value)} />
      <select aria-label="Conversation status" value={status} onChange={event => setStatus(event.target.value)}><option value="">All states</option>{['Active', 'Paused', 'Manual', 'Awaiting approval', 'Completed', 'Failed', 'Out of scope'].map(item => <option key={item}>{item}</option>)}</select>
      <select aria-label="Platform" value={platform} onChange={event => setPlatform(event.target.value)}><option value="">All platforms</option>{[...new Set(state.threads.filter(item => item.caseId === caseFile.id).map(item => item.platform))].map(item => <option key={item}>{item}</option>)}</select>
    </div><ThreadRows threads={threads} /></Panel>
  </>
}

function MessageBody({ message, thread }: { message: Message; thread: Thread }) {
  const { source } = useWorkspace()
  const entities = thread.indicators.map(item => ({ ...item, value: item.raw ?? item.value })).filter(item => item.sources.includes(message.id) && message.body.includes(item.value)).sort((a, b) => b.value.length - a.value.length)
  if (!entities.length) return <>{message.body}</>
  const regex = new RegExp(`(${entities.map(item => item.value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')).join('|')})`, 'g')
  return <>{message.body.split(regex).map((part, index) => {
    const indicator = entities.find(item => item.value === part)
    return indicator ? <button className="entity" title={indicator.classification} key={index} onClick={() => source(indicator.sources, indicator.value)}>{part}</button> : part
  })}</>
}

export function Conversation({ id }: { id: string }) {
  const { state, dispatch, role, go, notify } = useWorkspace()
  const thread = state.threads.find(item => item.id === id)
  const caseFile = state.cases.find(item => item.id === thread?.caseId)
  const [layer, setLayer] = useState('Original')
  const [tab, setTab] = useState('Planner')
  const [annotation, setAnnotation] = useState('')
  const [compose, setCompose] = useState('')
  const [generating, setGenerating] = useState(false)
  const [draftEdit, setDraftEdit] = useState<string | null>(null)
  const [closing, setClosing] = useState(false)
  const [handBack, setHandBack] = useState(false)
  const [reason, setReason] = useState('')
  const [typing, setTyping] = useState(false)
  const [clock, setClock] = useState(Date.now())
  const active = thread?.status === 'Active' && !state.paused && isInvestigator(role)
  useEffect(() => {
    if (!typing || !active) return
    const timer = window.setTimeout(() => { dispatch({ type: 'simulate', threadId: id, role }); setTyping(false) }, 1250)
    return () => window.clearTimeout(timer)
  }, [typing, active, id, role, dispatch])
  useEffect(() => {
    if (!active) setTyping(false)
  }, [active])
  useEffect(() => {
    if (!thread?.sendAt) return
    const timer = window.setInterval(() => setClock(Date.now()), 250)
    return () => window.clearInterval(timer)
  }, [thread?.sendAt])
  if (!thread || !caseFile) return <Empty title="Conversation unavailable" />
  async function checkProvider(path: 'connection' | 'history') {
    try {
      const response = await liveRequest(path, { caseId: caseFile!.id, threadId: id })
      const result = await response.json()
      notify(path === 'history' ? result.count + ' earlier messages imported.' : 'Account authenticated.')
    } catch (error) { notify(String(error)) }
  }
  const control = (action: 'Pause' | 'Resume' | 'Take over' | 'Hand back' | 'Stop & close' | 'Escalate', rationale?: string) => dispatch({ type: 'control', threadId: id, control: action, role, reason: rationale })
  const expired = approvalExpired(caseFile)
  const live = ['Active', 'Paused', 'Manual'].includes(thread.status)
  const writable = isInvestigator(role)
  const internal = caseFile.liveDemo
  const external = internal && !isLocalChannel(thread.platform)
  const hasBudget = thread.messages.length < caseFile.maxMessages && (caseFile.id === 'demo-case' || !caseFile.approvedAt || Date.now() - Date.parse(caseFile.approvedAt) < caseFile.maxHours * 3600000)
  const replyPermitted = (!external && thread.contact !== 'Inbound only') || thread.messages.some(item => item.author === 'Counterpart' && !item.historical)
  const canDraft = active && hasBudget
  const canSend = canDraft && replyPermitted
  const events = state.events.filter(event => event.threadId === id)
  const caseAssociations = state.associations.filter(item => item.threadIds.includes(id))
  const types = internal
    ? [...new Set(['Phone', 'UPI ID', 'Email', 'Wallet', 'Network', ...thread.indicators.map(item => item.type)])]
    : ['Phone', 'UPI ID', 'Wallet', 'Website', 'Location', 'Bank account']
  const result = types.map(type => ({ type, indicator: thread.indicators.find(item => item.type === type) }))
  const walletFound = thread.indicators.some(item => item.type === 'Wallet')
  const walletQuestion = 'Which network does that wallet reference use?'
  const walletQuestionAsked = thread.messages.some(item => item.author === 'AI agent' && item.body === walletQuestion)
  const nextQuestion = thread.draft ?? (walletFound
    ? walletQuestionAsked ? 'Is there supporting documentation for that wallet reference?' : walletQuestion
    : 'Is there another contact or listing reference?')
  return <>
    <PageHead title={thread.counterpart} description={thread.platform} parent={{ title: 'Unified inbox', click: () => go('inbox') }} actions={<><Badge dot>{expired && live ? 'Paused · approval expired' : thread.status}</Badge><Badge>{external ? 'TEST ACCOUNT' : internal && thread.platform !== simulatedMessenger ? 'SYNTHETIC' : 'SIMULATED'}</Badge></>} />
    <div className="conversation-toolbar">
      <div className="action-group">
        {!expired && (thread.status === 'Active' || thread.status === 'Manual') && <button className="btn" disabled={!writable} onClick={() => control('Pause')}><Pause size={16} />Pause</button>}
        {!expired && thread.status === 'Paused' && <button className="btn" disabled={!writable || state.paused} onClick={() => control('Resume')}><Play size={16} />Resume</button>}
        {live && (thread.status === 'Manual' ? <button className="btn" disabled={!writable || state.paused} onClick={() => setHandBack(true)}><Bot size={16} />{internal ? 'Resume automation' : 'Hand back to AI'}</button> : <button className="btn" disabled={!writable} onClick={() => control('Take over')}><Hand size={16} />Take over</button>)}
        {live && <><button className="btn" disabled={!writable} onClick={() => { control('Escalate'); notify('Conversation flagged for investigator review') }}><Flag size={16} />Escalate</button><button className="btn danger" disabled={!writable} onClick={() => setClosing(true)}><Square size={15} />Stop & close</button></>}
        {thread.status === 'Awaiting approval' && <button className="btn primary" onClick={() => go(caseFile.liveDemo ? 'approval' : `approval/${caseFile.id}`)}><ShieldCheck size={16} />Review engagement</button>}
      </div>
      <div className="action-group"><select aria-label="Autonomy mode" disabled={!writable || !live || (internal && caseFile.approvedMode !== 'Autonomous')} value={thread.mode} onChange={event => dispatch({ type: 'mode', threadId: id, role, mode: event.target.value as Mode })}><option>Suggest</option>{!caseFile.liveDemo && <option>Supervised</option>}<option>Autonomous</option></select><button className="btn" onClick={() => go(`reports?thread=${id}`)}><FileDown size={16} />Export</button></div>
    </div>
    {thread.status === 'Manual' && <div className="notice"><Hand size={17} />You are in control.</div>}
    {thread.flags.map((flag, index) => <div className="notice warning" key={index}><CircleAlert size={17} />{flag}</div>)}
    <div className="conversation-grid">
      <Panel title="Engagement context" className="context-panel">
        <div className="panel-body stack"><PlatformIcon platform={thread.platform} />
          <div><small>Engaging account</small><p>{thread.account}</p></div><div><small>Approved objective</small><p>{caseFile.objective}</p></div><div><small>Contact mode</small><p>{thread.contact}</p></div>
          <div><small>Message budget</small><p>{thread.messages.length} / {caseFile.maxMessages} messages</p><progress value={thread.messages.length} max={caseFile.maxMessages} /></div>
          <div><small>Limits</small><p>{caseFile.maxHours} hours · {caseFile.forbidden}</p></div>
          {external && thread.platform !== 'E-commerce' && thread.status !== 'Out of scope' && <>
            <button className="btn" onClick={() => checkProvider('connection')}>Check authentication</button>
            {state.historyPlatforms?.includes(thread.platform) && <button className="btn" disabled={thread.status !== 'Manual' || !hasBudget}
              onClick={() => checkProvider('history')}>Import earlier messages</button>}
          </>}
          {!internal && <ButtonLink onClick={() => go(`case/${caseFile.id}`)}>Open case</ButtonLink>}
          <ButtonLink onClick={() => go(caseFile.liveDemo ? 'approval' : `approval/${caseFile.id}`)}>View scope</ButtonLink>
          {!internal && thread.platform === 'E-commerce' && <ButtonLink onClick={() => go(`web/${id}`)}>Web session</ButtonLink>}
        </div>
      </Panel>
      <Panel title="Conversation" className="conversation-panel" action={<Layers size={17} className="dim" />}>
        <div className="tabs" role="group" aria-label="Conversation layers">{['Original', internal ? 'Summary' : 'AI summary', 'Annotations', 'Record'].map(item => <button key={item} className={layer === item ? 'selected' : ''} onClick={() => setLayer(item)}>{item}</button>)}</div>
        {layer === 'Original' && <div className="messages">
          {!thread.messages.length && <Empty title="No messages yet" description={external ? thread.platform === 'E-commerce' ? 'Open the approved shop to inspect its listing and contact interface.' : 'Send a fictional message from the authorized test account.' : internal ? 'Send a fictional message from Test Sender in another window.' : 'An approved simulation can receive the first fictional message.'} />}
          {thread.messages.map(message => <article key={message.id} className={`message ${message.author === 'Counterpart' ? 'incoming' : 'outgoing'}`}><div className="message-meta"><strong>{message.author}</strong><span>{thread.platform} · {formatTime(message.at)}</span></div><div className="message-bubble"><MessageBody message={message} thread={thread} />
            {(message.sealedHash || message.attachmentIds?.length || message.page || message.platformId || thread.platform === simulatedMessenger) && <SourceButton ids={[message.id]} />}</div><div className="message-meta bottom"><span>{message.id}{message.platformId && ` · ${message.platformId}`}</span><span>{message.historical && 'History · '}{state.deliveryUpdates?.[message.id]?.status ?? message.delivery}</span></div></article>)}
          {typing && <p className="dim">Preparing a simulated incoming message…</p>}
        </div>}
        {(layer === 'AI summary' || layer === 'Summary') && <div className="panel-body stack"><Badge>{internal ? 'Local analysis' : 'AI inference'}</Badge><p>{thread.indicators.length} source-linked indicators and {caseAssociations.length} suggested associations have been recorded.</p>{thread.indicators.map(item => <SourceButton ids={item.sources} key={item.id} title={item.value}>{item.type}: {item.value}</SourceButton>)}</div>}
        {layer === 'Annotations' && <div className="panel-body stack">{thread.annotations.map((note, index) => <div className="notice" key={index}>{note}</div>)}{!thread.annotations.length && <p className="dim">No investigator annotations.</p>}<form className="stack" onSubmit={event => { event.preventDefault(); dispatch({ type: 'annotate', threadId: id, text: annotation, role }); setAnnotation('') }}><Field label="Investigator annotation"><textarea disabled={!writable} rows={3} value={annotation} onChange={event => setAnnotation(event.target.value)} /></Field><button className="btn" disabled={!annotation.trim() || !writable}>Add annotation</button></form></div>}
        {layer === 'Record' && <ConsolidatedRecord caseFile={caseFile} thread={thread} />}
        {layer === 'Original' && <div className="composer stack">
          {thread.status === 'Manual' && <form className="compose-row" onSubmit={event => { event.preventDefault(); dispatch({ type: 'send', threadId: id, message: compose, role }); setCompose('') }}><input disabled={!writable} aria-label={internal ? "Manual test reply" : "Manual simulated reply"} value={compose} onChange={event => setCompose(event.target.value)} placeholder={internal ? "Write a test reply…" : "Write a simulated reply…"} /><button className="btn primary" disabled={!writable || !compose.trim() || !hasBudget || !replyPermitted}><Send size={16} />Send</button></form>}
          {thread.draft && thread.status !== 'Manual' && <div className="draft-box"><strong><Bot size={16} />{thread.sendAt ? `Sending in ${Math.max(0, Math.ceil((thread.sendAt - clock) / 1000))}s` : internal ? 'Suggested reply · ' + thread.draftSource : 'AI draft'}</strong>{draftEdit === null ? <p>{thread.draft}</p> : <input aria-label={internal ? "Edit suggested reply" : "Edit AI draft"} value={draftEdit} onChange={event => setDraftEdit(event.target.value)} />}
            <div className="action-group"><button className="btn" disabled={!canDraft} onClick={() => { dispatch({ type: 'draft', threadId: id, role }); setDraftEdit(null) }}>Cancel draft</button>
              <button className="btn" disabled={!canDraft || (draftEdit !== null && !draftEdit.trim())} onClick={() => { if (draftEdit === null) { setDraftEdit(thread.draft ?? ''); dispatch({ type: 'draft', threadId: id, text: thread.draft, role }) } else { dispatch({ type: 'draft', threadId: id, text: draftEdit, role }); setDraftEdit(null) } }}>{draftEdit === null ? 'Edit' : 'Save draft'}</button>
              {internal && state.ollamaModel && <button className="btn" disabled={!canDraft || generating || draftEdit !== null || thread.mode !== 'Suggest'} onClick={async () => {
                setGenerating(true)
                try { await liveRequest('suggest', { caseId: caseFile.id, threadId: id }) }
                catch (error) { notify(String(error)) }
                finally { setGenerating(false) }
              }}>{generating ? 'Generating…' : 'Draft with Ollama'}</button>}
              <button className="btn primary" disabled={!canSend || draftEdit !== null} onClick={() => dispatch({ type: 'send', threadId: id, role })}><Send size={15} />Send draft</button>
            </div></div>}
          {internal && thread.platform === 'E-commerce' && <button className="btn primary" disabled={!canDraft || !!thread.draft} onClick={() => dispatch({ type: 'shop', threadId: id, role })}>Open test shop</button>}
          {!internal && <button className="btn" disabled={!canDraft || typing || thread.step >= 4 || !!thread.draft} onClick={() => setTyping(true)}><Play size={15} />Simulate next message</button>}
        </div>}
      </Panel>
      <Panel title={internal ? "Reply selection" : "AI reasoning"} className="reasoning-panel" action={<Bot size={17} className="dim" />}>
        <div className="tabs" role="group" aria-label="Conversation analysis">{['Planner', 'Findings', 'Actions'].map(item => <button key={item} className={tab === item ? 'selected' : ''} onClick={() => setTab(item)}>{item}</button>)}</div>
        {tab === 'Planner' && <div className="panel-body stack"><strong className="inline-meta"><ListChecks size={17} />Intelligence checklist</strong>{result.map(({ type, indicator }) => <div className="check-line" key={type}>{indicator ? <><Check size={15} /><SourceButton ids={indicator.sources} title={indicator.value}>{type}</SourceButton></> : <><span className="check-empty" />{type}</>}</div>)}
          {internal ? <div className="draft-box"><strong>Reply selection</strong>
            {state.events.filter(item => item.threadId === id && item.label === 'Follow-up focus').slice(0, 1).map(item =>
              <div key={item.id}><p>{item.detail}</p><SourceButton ids={item.sources ?? []} /></div>)}
            {state.ollamaModel && thread.messages.length > 0 && !state.events.some(item => item.threadId === id && item.label === 'Follow-up focus') && <p>{nextFocus(state, thread).topic}</p>}<p>{state.ollamaModel ? 'Ollama uses recent messages to generate a validated follow-up.' : external ? 'Configure Ollama for AI replies. You can take over and send a public listing question manually.' : 'The classifier selects a question using recent messages and extracted indicators.'}</p></div> : <>
          <div className="draft-box"><strong>Next question</strong><p>{nextQuestion}</p><small>{walletFound ? 'A new wallet reference changed the investigation focus.' : 'Follow up on information missing from the approved objective.'}</small></div>
          <button className="btn" disabled={!canDraft || walletFound} onClick={() => dispatch({ type: 'simulate', threadId: id, role, variant: 'surprise' })}><Flag size={15} />Inject surprise</button>
          <button className="btn" disabled={!canDraft} onClick={() => dispatch({ type: 'simulate', threadId: id, role, variant: 'blocked' })}>Run blocked-action demo</button></>}
        </div>}
        {tab === 'Findings' && <div className="panel-body stack">{thread.indicators.map(item => <div key={item.id} className="finding"><SourceButton ids={item.sources} title={item.value}>{item.type}: {item.value}</SourceButton><Badge>{item.review}</Badge></div>)}{caseAssociations.some(item => item.id === 'M-001') && <div className="notice warning"><CircleAlert size={16} /><span>Conflicting location claims: Mumbai and Dubai. <SourceButton ids={['C1-MSG-1', 'C2-MSG-1']}>Compare sources</SourceButton></span></div>}{!thread.indicators.length && <Empty title="No findings" />}</div>}
        {tab === 'Actions' && <EventList events={events} compact />}
      </Panel>
    </div>
    {closing && <Modal title="Stop and close conversation" close={() => setClosing(false)}><form className="stack" onSubmit={event => { event.preventDefault(); control('Stop & close', reason); setClosing(false) }}><Field label="Closure reason"><textarea required value={reason} onChange={event => setReason(event.target.value)} /></Field><button className="btn danger" disabled={!reason.trim()}>Stop & close</button></form></Modal>}
    {handBack && <Modal title={internal ? "Resume automation" : "Confirm hand-back to AI"} close={() => setHandBack(false)}><div className="stack"><p>{caseFile.objective}</p><p className="dim">{thread.contact} · {caseFile.maxMessages} messages · {caseFile.maxHours} hours</p><button className="btn primary" onClick={() => { control('Hand back'); setHandBack(false) }}>Confirm approved scope</button></div></Modal>}
  </>
}
