import { cloneElement, isValidElement, useEffect, useId, useState } from 'react'
import type { ReactNode } from 'react'
import { ArrowLeft, ArrowRight, Bot, Check, ChevronRight, CircleAlert, FileDown, Flag, Hand, Layers, ListChecks, Pause, Play, Plus, Send, ShieldCheck, Square, Trash2 } from 'lucide-react'
import { accountFor, blankCase, categories, formatDate, formatTime, initialLead, platforms } from './model'
import type { CaseFile, Lead, Message, Mode, Platform, Thread } from './model'
import { canOperate, canReview } from './store'
import { Badge, ButtonLink, Empty, EventList, Modal, PageHead, Panel, PlatformIcon, SourceButton, useWorkspace } from './ui'

export function Cases() {
  const { state, go, setCase, role } = useWorkspace()
  const [filter, setFilter] = useState('')
  const [query, setQuery] = useState('')
  const cases = state.cases.filter(item => (!filter || item.approval === filter) && `${item.ref} ${item.category} ${item.investigator}`.toLowerCase().includes(query.toLowerCase()))
  return <>
    <PageHead title="Cases" description="Create cases and review investigation progress." actions={<button className="btn primary" disabled={!canOperate(role)} onClick={() => go('cases/new')}><Plus size={17} />New case</button>} />
    <Panel>
      <div className="filters"><input aria-label="Search cases" placeholder="Search cases…" value={query} onChange={event => setQuery(event.target.value)} /><select aria-label="Approval status" value={filter} onChange={event => setFilter(event.target.value)}><option value="">All approval states</option><option>Approved</option><option>Awaiting approval</option><option>Rejected</option></select></div>
      {cases.length ? <div className="table-wrap"><table><thead><tr><th>Case reference</th><th>Category</th><th>Lead investigator</th><th>Priority</th><th>Engagement</th><th>Date</th><th /></tr></thead><tbody>
        {cases.map(item => <tr key={item.id}><td><button className="text-btn" onClick={() => { setCase(item.id); go(`case/${item.id}`) }}>{item.ref}</button></td><td>{item.category}</td><td>{item.investigator}</td><td><Badge>{item.priority}</Badge></td><td><Badge>{item.approval}</Badge></td><td>{formatDate(item.date)}</td><td><ChevronRight size={16} className="dim" /></td></tr>)}
      </tbody></table></div> : <Empty title="No matching cases" />}
    </Panel>
  </>
}

const steps = ['Case basics', 'Counterpart leads', 'Background', 'Accounts and scope', 'Objective and limits', 'Review']
const eligible = (Object.keys(platforms) as Platform[]).filter(platform => platforms[platform].accounts > 0)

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
    setError('')
    if (step === 0 && state.cases.some(item => item.ref.toLowerCase() === form.ref.trim().toLowerCase())) {
      setError('This case reference already exists.')
      return
    }
    if (step < steps.length - 1) { setStep(step + 1); return }
    if (!canOperate(role)) return
    const caseFile = { ...form, ref: form.ref.trim(), objective: form.objective.trim(), leads: form.leads.map(lead => ({ ...lead, counterpart: lead.counterpart.trim(), account: lead.account.trim() })) }
    if (!caseFile.ref || !caseFile.objective || caseFile.leads.some(lead => !lead.counterpart || !lead.account)) { setError('Enter a case reference, lead, connected account and objective.'); return }
    dispatch({ type: 'create', caseFile, role })
    setCase(caseFile.id)
    go(`approval/${caseFile.id}`)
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
                <Field label="Platform"><select value={lead.platform} onChange={event => { const platform = event.target.value as Platform; updateLead(index, { platform, account: accountFor(platform), contact: 'Inbound only' }) }}>{eligible.map(item => <option key={item}>{item}</option>)}</select></Field>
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
            {step === 5 && <div className="wide"><ScopeSummary caseFile={form} /><div className="notice"><ShieldCheck size={18} />The engagement stays awaiting approval until an investigator or supervisor reviews its scope.</div></div>}
            {error && <p className="form-error wide" role="alert">{error}</p>}
          </div>
          <div className="form-actions"><button className="btn" type="button" onClick={() => step ? setStep(step - 1) : go('cases')}><ArrowLeft size={16} />{step ? 'Back' : 'Cancel'}</button><button className="btn primary" type="submit" disabled={!canOperate(role)}>{step === 5 ? 'Submit for approval' : 'Continue'}<ArrowRight size={16} /></button></div>
        </form>
      </Panel>
    </div>
  </>
}

function ScopeSummary({ caseFile }: { caseFile: CaseFile }) {
  return <dl className="details">
    <div><dt>Case reference</dt><dd>{caseFile.ref}</dd></div><div><dt>Category</dt><dd>{caseFile.category}</dd></div>
    <div><dt>Investigator</dt><dd>{caseFile.investigator} · {caseFile.unit}</dd></div><div><dt>Objective</dt><dd>{caseFile.objective}</dd></div>
    <div><dt>Lead and account</dt><dd>{caseFile.leads.map(lead => <span className="line" key={`${lead.platform}-${lead.counterpart}`}>{lead.counterpart} · {lead.platform} · {lead.account} · {lead.contact}</span>)}</dd></div>
    <div><dt>Limits</dt><dd>{caseFile.maxMessages} messages · {caseFile.maxHours} hours</dd></div>
    {caseFile.allowed && <div><dt>Permitted topics</dt><dd>{caseFile.allowed}</dd></div>}{caseFile.forbidden && <div><dt>Forbidden topics</dt><dd>{caseFile.forbidden}</dd></div>}
    {caseFile.domains && <div><dt>Allowed domains</dt><dd>{caseFile.domains}</dd></div>}{caseFile.workingHours && <div><dt>Working hours</dt><dd>{caseFile.workingHours}</dd></div>}
    {caseFile.triggers && <div><dt>Escalation triggers</dt><dd>{caseFile.triggers}</dd></div>}{caseFile.background && <div><dt>Background</dt><dd>{caseFile.background}</dd></div>}
    {caseFile.references && <div><dt>Prior references</dt><dd>{caseFile.references}</dd></div>}{!!caseFile.files.length && <div><dt>Attachment names</dt><dd>{caseFile.files.join(', ')}</dd></div>}
  </dl>
}

export function CaseWorkspace({ id }: { id: string }) {
  const { state, go, setCase, dispatch, role } = useWorkspace()
  const item = state.cases.find(candidate => candidate.id === id)
  if (!item) return <Empty title="Case unavailable" />
  const threads = state.threads.filter(thread => thread.caseId === item.id)
  const related = [{ title: 'Indicators', path: 'indicators' }, { title: 'Intelligence graph', path: 'graph' }, { title: 'Fraud analysis', path: 'fraud' }, { title: 'Profiles', path: 'profiles' }, { title: 'Evidence', path: 'evidence' }, { title: 'Reports', path: 'reports' }]
  return <>
    <PageHead title={item.ref} parent={{ title: 'Cases', click: () => go('cases') }} description={item.category} actions={<><Badge dot>{item.approval}</Badge><button className="btn" disabled={!canOperate(role) || !threads.some(thread => thread.status === 'Active')} onClick={() => threads.filter(thread => thread.status === 'Active').forEach(thread => dispatch({ type: 'control', threadId: thread.id, control: 'Pause', role }))}><Pause size={16} />Pause case</button></>} />
    <div className="dashboard-row">
      <Panel title="Case overview" action={<ButtonLink onClick={() => go(`approval/${item.id}`)}>Engagement scope</ButtonLink>}><ScopeSummary caseFile={item} /></Panel>
      <Panel title="Conversations"><ThreadRows threads={threads} /></Panel>
    </div>
    <Panel title="Investigation records"><div className="case-links">{related.map(link => <button className="btn" key={link.path} onClick={() => { setCase(item.id); go(link.path) }}>{link.title}<ArrowUpRightIcon /></button>)}</div></Panel>
  </>
}

function ArrowUpRightIcon() { return <ChevronRight size={15} /> }

export function Approval({ id }: { id: string }) {
  const { state, dispatch, go, role } = useWorkspace()
  const item = state.cases.find(candidate => candidate.id === id)
  const [mode, setMode] = useState<Mode>('Suggest')
  const [reason, setReason] = useState('')
  const [objective, setObjective] = useState(item?.objective ?? '')
  const [editing, setEditing] = useState(false)
  if (!item) return <Empty title="Approval unavailable" />
  const threads = state.threads.filter(thread => thread.caseId === id)
  const pending = item.approval === 'Awaiting approval'
  return <>
    <PageHead title="Engagement approval" description={item.ref} parent={{ title: 'Approvals & alerts', click: () => go('approvals') }} actions={<Badge dot>{item.approval}</Badge>} />
    <div className="dashboard-row">
      <Panel title="Proposed scope"><ScopeSummary caseFile={item} /></Panel>
      <Panel title="Authorization" description="Review permissions and autonomy before approving.">
        <div className="panel-body stack">
          <div className="notice"><ShieldCheck size={19} />Only fictional inputs and simulated accounts are available.</div>
          <div className="check-line"><Check size={17} />Accounts and contact modes recorded</div><div className="check-line"><Check size={17} />Original records are read-only</div>
          {pending ? <>
            <Field label="Autonomy mode"><select value={mode} onChange={event => setMode(event.target.value as Mode)}><option>Suggest</option><option>Supervised</option><option>Autonomous</option></select></Field>
            <Field label="Decision notes (required for rejection)"><textarea rows={3} value={reason} onChange={event => setReason(event.target.value)} /></Field>
            <div className="action-group"><button className="btn danger" disabled={!reason.trim() || !canOperate(role)} onClick={() => dispatch({ type: 'approval', caseId: id, decision: 'Rejected', role, reason })}>Reject</button><button className="btn primary" disabled={!canOperate(role)} onClick={() => dispatch({ type: 'approval', caseId: id, decision: 'Approved', role, reason: reason.trim() || undefined, mode })}><Check size={16} />Approve engagement</button></div>
          </> : <>
            {item.approvedAt && <p className="dim">Approved {formatDate(item.approvedAt)} at {formatTime(item.approvedAt)}</p>}
            {threads[0] && item.approval === 'Approved' && <button className="btn primary" onClick={() => go(`conversation/${threads[0].id}`)}>Open conversation<ArrowRight size={16} /></button>}
            <button className="btn" disabled={!canOperate(role)} onClick={() => setEditing(true)}>Request scope change</button>
          </>}
        </div>
      </Panel>
    </div>
    <Panel title="Approval history"><EventList events={state.events.filter(event => event.kind === 'Approval' && event.caseId === id)} /></Panel>
    {editing && <Modal title="Request scope change" close={() => setEditing(false)}><form className="stack" onSubmit={event => { event.preventDefault(); dispatch({ type: 'rescope', caseId: id, role, objective }); setEditing(false) }}>
      <Field label="Revised objective"><textarea required value={objective} onChange={event => setObjective(event.target.value)} /></Field><div className="notice"><CircleAlert size={17} />Submitting a revised objective pauses the engagement until it is approved again.</div>
      <button className="btn primary" disabled={!objective.trim() || objective.trim() === item.objective}>Submit for approval</button>
    </form></Modal>}
  </>
}

export function Approvals() {
  const { state, go, setCase } = useWorkspace()
  const waiting = state.cases.filter(item => item.approval === 'Awaiting approval')
  return <><PageHead title="Approvals & alerts" description="Review pending engagement scopes and operational alerts." />
    <Panel title="Pending approvals" action={<Badge>{String(waiting.length)}</Badge>}>{waiting.length ? <div className="attention-list">{waiting.map(item => <button className="attention-item" key={item.id} onClick={() => { setCase(item.id); go(`approval/${item.id}`) }}><span className="feature-icon amber"><ShieldCheck size={17} /></span><span className="attention-copy"><strong>{item.ref}</strong><small>{item.category} · {item.investigator}</small></span><Badge>{item.approval}</Badge><ChevronRight size={15} /></button>)}</div> : <Empty title="No pending approvals" />}</Panel>
    <Panel title="Alerts"><EventList events={state.events.filter(item => item.kind === 'Alert')} /></Panel>
  </>
}

export function ThreadRows({ threads }: { threads: Thread[] }) {
  const { go, state } = useWorkspace()
  if (!threads.length) return <Empty title="No matching conversations" />
  return <div className="thread-list">{threads.map(thread => <button className="thread-row" key={thread.id} onClick={() => go(`conversation/${thread.id}`)}>
    <PlatformIcon platform={thread.platform} /><span className="attention-copy"><strong>{thread.counterpart}</strong><small>{thread.platform} · {state.cases.find(item => item.id === thread.caseId)?.ref}</small></span>
    <span className="thread-preview">{thread.messages.at(-1)?.body ?? 'No messages recorded'}</span><Badge dot>{thread.status}</Badge><ChevronRight size={16} className="dim" />
  </button>)}</div>
}

export function Inbox({ search }: { search: string }) {
  const { state } = useWorkspace()
  const [status, setStatus] = useState(new URLSearchParams(search).get('status') ?? '')
  const [platform, setPlatform] = useState('')
  const [query, setQuery] = useState('')
  const [caseId, setCaseId] = useState('')
  const threads = state.threads.filter(thread => (!status || thread.status === status) && (!platform || thread.platform === platform) &&
    (!caseId || thread.caseId === caseId) && `${thread.counterpart} ${thread.messages.at(-1)?.body ?? ''}`.toLowerCase().includes(query.toLowerCase()))
  return <><PageHead title="Unified inbox" description="Review conversations and intervene in simulated engagements." />
    <Panel><div className="filters"><input aria-label="Search conversations" placeholder="Search conversations…" value={query} onChange={event => setQuery(event.target.value)} />
      <select aria-label="Conversation status" value={status} onChange={event => setStatus(event.target.value)}><option value="">All states</option>{['Active', 'Paused', 'Manual', 'Awaiting approval', 'Completed', 'Failed'].map(item => <option key={item}>{item}</option>)}</select>
      <select aria-label="Platform" value={platform} onChange={event => setPlatform(event.target.value)}><option value="">All platforms</option>{Object.keys(platforms).map(item => <option key={item}>{item}</option>)}</select>
      <select aria-label="Case" value={caseId} onChange={event => setCaseId(event.target.value)}><option value="">All cases</option>{state.cases.map(item => <option value={item.id} key={item.id}>{item.ref}</option>)}</select>
    </div><ThreadRows threads={threads} /></Panel>
  </>
}

function MessageBody({ message, thread }: { message: Message; thread: Thread }) {
  const { source } = useWorkspace()
  const entities = thread.indicators.filter(item => item.sources.includes(message.id) && message.body.includes(item.value)).sort((a, b) => b.value.length - a.value.length)
  if (!entities.length) return <>{message.body}</>
  const regex = new RegExp(`(${entities.map(item => item.value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')).join('|')})`, 'g')
  return <>{message.body.split(regex).map((part, index) => {
    const indicator = entities.find(item => item.value === part)
    return indicator ? <button className="entity" title={indicator.classification} key={index} onClick={() => source(indicator.sources, indicator.value)}>{part}</button> : part
  })}</>
}

export function Conversation({ id }: { id: string }) {
  const { state, dispatch, role, go, setCase, notify } = useWorkspace()
  const thread = state.threads.find(item => item.id === id)
  const caseFile = state.cases.find(item => item.id === thread?.caseId)
  const [layer, setLayer] = useState('Original')
  const [tab, setTab] = useState('Planner')
  const [annotation, setAnnotation] = useState('')
  const [compose, setCompose] = useState('')
  const [draftEdit, setDraftEdit] = useState<string | null>(null)
  const [closing, setClosing] = useState(false)
  const [handBack, setHandBack] = useState(false)
  const [reason, setReason] = useState('')
  const [typing, setTyping] = useState(false)
  const [clock, setClock] = useState(Date.now())
  const active = thread?.status === 'Active' && !state.paused && canOperate(role)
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
  const control = (action: 'Pause' | 'Resume' | 'Take over' | 'Hand back' | 'Stop & close' | 'Escalate', rationale?: string) => dispatch({ type: 'control', threadId: id, control: action, role, reason: rationale })
  const live = ['Active', 'Paused', 'Manual'].includes(thread.status)
  const writable = canOperate(role)
  const hasBudget = thread.messages.length < caseFile.maxMessages && (caseFile.id === 'demo-case' || !caseFile.approvedAt || Date.now() - Date.parse(caseFile.approvedAt) < caseFile.maxHours * 3600000)
  const replyPermitted = thread.contact !== 'Inbound only' || thread.messages.some(item => item.author === 'Counterpart')
  const canDraft = active && hasBudget
  const canSend = canDraft && replyPermitted
  const events = state.events.filter(event => event.threadId === id)
  const caseAssociations = state.associations.filter(item => item.threadIds.includes(id))
  const result = ['Phone', 'UPI ID', 'Wallet', 'Website', 'Location', 'Bank account'].map(type => ({ type, indicator: thread.indicators.find(item => item.type === type) }))
  return <>
    <PageHead title={thread.counterpart} description={`${thread.platform} · ${caseFile.ref}`} parent={{ title: 'Unified inbox', click: () => go('inbox') }} actions={<><Badge dot>{thread.status}</Badge><Badge>SIMULATED</Badge></>} />
    <div className="conversation-toolbar">
      <div className="action-group">
        {thread.status === 'Active' && <button className="btn" disabled={!writable} onClick={() => control('Pause')}><Pause size={16} />Pause</button>}
        {thread.status === 'Paused' && <button className="btn" disabled={!writable || state.paused} onClick={() => control('Resume')}><Play size={16} />Resume</button>}
        {live && (thread.status === 'Manual' ? <button className="btn" disabled={!writable || state.paused} onClick={() => setHandBack(true)}><Bot size={16} />Hand back to AI</button> : <button className="btn" disabled={!writable} onClick={() => control('Take over')}><Hand size={16} />Take over</button>)}
        {live && <><button className="btn" disabled={!writable} onClick={() => { control('Escalate'); notify('Supervisor review requested') }}><Flag size={16} />Escalate</button><button className="btn danger" disabled={!writable} onClick={() => setClosing(true)}><Square size={15} />Stop & close</button></>}
        {thread.status === 'Awaiting approval' && <button className="btn primary" onClick={() => go(`approval/${caseFile.id}`)}><ShieldCheck size={16} />Review engagement</button>}
      </div>
      <div className="action-group"><select aria-label="Autonomy mode" disabled={!writable || !live} value={thread.mode} onChange={event => dispatch({ type: 'mode', threadId: id, role, mode: event.target.value as Mode })}><option>Suggest</option><option>Supervised</option><option>Autonomous</option></select><button className="btn" onClick={() => { setCase(caseFile.id); go(`reports?thread=${id}`) }}><FileDown size={16} />Export</button></div>
    </div>
    {thread.status === 'Manual' && <div className="notice"><Hand size={17} />You are in control.</div>}
    {thread.flags.map((flag, index) => <div className="notice warning" key={index}><CircleAlert size={17} />{flag}</div>)}
    <div className="conversation-grid">
      <Panel title="Engagement context" className="context-panel">
        <div className="panel-body stack"><PlatformIcon platform={thread.platform} />
          <div><small>Engaging account</small><p>{thread.account}</p></div><div><small>Approved objective</small><p>{caseFile.objective}</p></div><div><small>Contact mode</small><p>{thread.contact}</p></div>
          <div><small>Message budget</small><p>{thread.messages.length} / {caseFile.maxMessages} messages</p><progress value={thread.messages.length} max={caseFile.maxMessages} /></div>
          <div><small>Limits</small><p>{caseFile.maxHours} hours · {caseFile.forbidden}</p></div>
          <ButtonLink onClick={() => go(`case/${caseFile.id}`)}>Open case</ButtonLink>
          <ButtonLink onClick={() => go(`approval/${caseFile.id}`)}>View scope</ButtonLink>
          {thread.platform === 'E-commerce' && <ButtonLink onClick={() => go(`web/${id}`)}>Web session</ButtonLink>}
        </div>
      </Panel>
      <Panel title="Conversation" className="conversation-panel" action={<Layers size={17} className="dim" />}>
        <div className="tabs" role="group" aria-label="Conversation layers">{['Original', 'AI summary', 'Annotations', 'Record'].map(item => <button key={item} className={layer === item ? 'selected' : ''} onClick={() => setLayer(item)}>{item}</button>)}</div>
        {layer === 'Original' && <div className="messages">
          {!thread.messages.length && <Empty title="No messages yet" description="An approved simulation can receive the first fictional message." />}
          {thread.messages.map(message => <article key={message.id} className={`message ${message.author === 'Counterpart' ? 'incoming' : 'outgoing'}`}><div className="message-meta"><strong>{message.author}</strong><span>{thread.platform} · {formatTime(message.at)}</span></div><div className="message-bubble"><MessageBody message={message} thread={thread} /></div><div className="message-meta bottom"><span>{message.id}</span><span>{message.delivery}</span></div></article>)}
          {typing && <p className="dim">Preparing a simulated incoming message…</p>}
        </div>}
        {layer === 'AI summary' && <div className="panel-body stack"><Badge>AI inference</Badge><p>{thread.indicators.length} source-linked indicators and {caseAssociations.length} suggested associations have been recorded.</p>{thread.indicators.map(item => <SourceButton ids={item.sources} key={item.id} title={item.value}>{item.type}: {item.value}</SourceButton>)}</div>}
        {layer === 'Annotations' && <div className="panel-body stack">{thread.annotations.map((note, index) => <div className="notice" key={index}>{note}</div>)}{!thread.annotations.length && <p className="dim">No investigator annotations.</p>}<form className="stack" onSubmit={event => { event.preventDefault(); dispatch({ type: 'annotate', threadId: id, text: annotation, role }); setAnnotation('') }}><Field label="Investigator annotation"><textarea rows={3} value={annotation} onChange={event => setAnnotation(event.target.value)} /></Field><button className="btn" disabled={!annotation.trim() || !canReview(role)}>Add annotation</button></form></div>}
        {layer === 'Record' && <div className="panel-body stack"><ScopeSummary caseFile={caseFile} /><div className="inline-meta"><Badge>{platforms[thread.platform].state}</Badge><Badge>{thread.status}</Badge><Badge>{state.fraudReviews[id] ?? 'Pending'}</Badge></div><p>{thread.messages.length} messages · {events.length} actions · {thread.indicators.length} indicators · {caseAssociations.length} associated accounts · {thread.annotations.length} annotations</p><SourceButton ids={thread.messages.map(item => item.id)}>Original evidence</SourceButton><ButtonLink onClick={() => { setCase(caseFile.id); go(`reports?thread=${id}`) }}>Consolidated report</ButtonLink></div>}
        {layer === 'Original' && <div className="composer stack">
          {thread.status === 'Manual' && <form className="compose-row" onSubmit={event => { event.preventDefault(); dispatch({ type: 'send', threadId: id, message: compose, role }); setCompose('') }}><input aria-label="Manual simulated reply" value={compose} onChange={event => setCompose(event.target.value)} placeholder="Write a simulated reply…" /><button className="btn primary" disabled={!writable || !compose.trim() || !hasBudget || !replyPermitted}><Send size={16} />Send</button></form>}
          {thread.draft && thread.status !== 'Manual' && <div className="draft-box"><strong><Bot size={16} />{thread.sendAt ? `Sending in ${Math.max(0, Math.ceil((thread.sendAt - clock) / 1000))}s` : 'AI draft'}</strong>{draftEdit === null ? <p>{thread.draft}</p> : <input aria-label="Edit AI draft" value={draftEdit} onChange={event => setDraftEdit(event.target.value)} />}
            <div className="action-group"><button className="btn" disabled={!canDraft} onClick={() => { dispatch({ type: 'draft', threadId: id, role }); setDraftEdit(null) }}>Cancel draft</button>
              <button className="btn" disabled={!canDraft || (draftEdit !== null && !draftEdit.trim())} onClick={() => { if (draftEdit === null) { setDraftEdit(thread.draft ?? ''); dispatch({ type: 'draft', threadId: id, text: thread.draft, role }) } else { dispatch({ type: 'draft', threadId: id, text: draftEdit, role }); setDraftEdit(null) } }}>{draftEdit === null ? 'Edit' : 'Save draft'}</button>
              <button className="btn primary" disabled={!canSend || draftEdit !== null} onClick={() => dispatch({ type: 'send', threadId: id, role })}><Send size={15} />Send draft</button>
            </div></div>}
          <button className="btn" disabled={!canDraft || typing || thread.step >= 4 || !!thread.draft} onClick={() => setTyping(true)}><Play size={15} />Simulate next message</button>
        </div>}
      </Panel>
      <Panel title="AI reasoning" className="reasoning-panel" action={<Bot size={17} className="dim" />}>
        <div className="tabs" role="group" aria-label="AI reasoning sections">{['Planner', 'Findings', 'Actions'].map(item => <button key={item} className={tab === item ? 'selected' : ''} onClick={() => setTab(item)}>{item}</button>)}</div>
        {tab === 'Planner' && <div className="panel-body stack"><strong className="inline-meta"><ListChecks size={17} />Intelligence checklist</strong>{result.map(({ type, indicator }) => <div className="check-line" key={type}>{indicator ? <><Check size={15} /><SourceButton ids={indicator.sources} title={indicator.value}>{type}</SourceButton></> : <><span className="check-empty" />{type}</>}</div>)}
          <div className="draft-box"><strong>Next question</strong><p>{thread.draft ?? (thread.indicators.some(item => item.type === 'Wallet') ? 'Which network does that wallet reference use?' : 'Is there another contact or listing reference?')}</p><small>{thread.indicators.some(item => item.type === 'Wallet') ? 'A new wallet reference changed the investigation focus.' : 'Follow up on information missing from the approved objective.'}</small></div>
          <button className="btn" disabled={!canDraft || thread.indicators.some(item => item.type === 'Wallet')} onClick={() => dispatch({ type: 'simulate', threadId: id, role, variant: 'surprise' })}><Flag size={15} />Inject surprise</button>
          <button className="btn" disabled={!canDraft} onClick={() => dispatch({ type: 'simulate', threadId: id, role, variant: 'blocked' })}>Run blocked-action demo</button>
        </div>}
        {tab === 'Findings' && <div className="panel-body stack">{thread.indicators.map(item => <div key={item.id} className="finding"><SourceButton ids={item.sources} title={item.value}>{item.type}: {item.value}</SourceButton><Badge>{item.review}</Badge></div>)}{caseAssociations.some(item => item.id === 'M-001') && <div className="notice warning"><CircleAlert size={16} /><span>Conflicting location claims: Mumbai and Dubai. <SourceButton ids={['C1-MSG-1', 'C2-MSG-1']}>Compare sources</SourceButton></span></div>}{!thread.indicators.length && <Empty title="No findings" />}</div>}
        {tab === 'Actions' && <EventList events={events} compact />}
      </Panel>
    </div>
    {closing && <Modal title="Stop and close conversation" close={() => setClosing(false)}><form className="stack" onSubmit={event => { event.preventDefault(); control('Stop & close', reason); setClosing(false) }}><Field label="Closure reason"><textarea required value={reason} onChange={event => setReason(event.target.value)} /></Field><button className="btn danger" disabled={!reason.trim()}>Stop & close</button></form></Modal>}
    {handBack && <Modal title="Confirm hand-back to AI" close={() => setHandBack(false)}><div className="stack"><p>{caseFile.objective}</p><p className="dim">{thread.contact} · {caseFile.maxMessages} messages · {caseFile.maxHours} hours</p><button className="btn primary" onClick={() => { control('Hand back'); setHandBack(false) }}>Confirm approved scope</button></div></Modal>}
  </>
}
