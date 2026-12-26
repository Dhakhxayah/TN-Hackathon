import { useState } from 'react'
import { AlertTriangle, ArrowRight, Bot, Check, ChevronRight, CircleHelp, FlaskConical, Pause, Play, RotateCcw, ShieldCheck } from 'lucide-react'
import { ClueCard } from './ClueQueue'
import { caseClues } from './clues'
import { platforms } from './model'
import { isInvestigator } from './store'
import { Badge, ButtonLink, Empty, EventList, Modal, PageHead, Panel, PlatformIcon, useWorkspace } from './ui'

const platformKeys = Object.keys(platforms) as (keyof typeof platforms)[]
const functions = ['Account connection & authentication', 'Receive messages', 'Send permitted messages', 'Retrieve history', 'Monitor delivery and connection', 'Handle attachments', 'Report restrictions and errors']

export function Integrations({ id }: { id?: string }) {
  const { state, caseFile, go, notify, role } = useWorkspace()
  const [connect, setConnect] = useState(false)
  const platform = platformKeys.find(item => item === id)
  const webSessions = state.threads.filter(thread => thread.caseId === caseFile.id && ['C4', 'C5'].includes(thread.id))
  if (platform) {
    const item = platforms[platform]
    return <><PageHead title={platform} description={item.note} parent={{ title: 'Integrations', click: () => go('integrations') }} actions={<><Badge dot>{item.state}</Badge><Badge>SIMULATED</Badge></>} />
      <div className="dashboard-row"><Panel title="Connector account"><div className="panel-body stack"><PlatformIcon platform={platform} /><p>{item.accounts} simulated {item.accounts === 1 ? 'account' : 'accounts'}</p><p className="dim">Live demonstration status: No</p><button className="btn primary" disabled={role !== 'Administrator'} onClick={() => setConnect(true)}>Connect account</button>
        {role !== 'Administrator' && <p className="dim">Only administrators can connect accounts.</p>}{platform === 'E-commerce' && webSessions.length > 0 && <div className="action-group">{webSessions.map(thread => <ButtonLink key={thread.id} onClick={() => go(`web/${thread.id}`)}>{thread.id === 'C4' ? 'ShopNest session' : 'MegaDeal session'}</ButtonLink>)}</div>}</div></Panel>
      <Panel title="Standard functions"><div className="panel-body stack">{functions.map((name, index) => <div className="finding" key={name}><span>{name}</span><Badge>{index === 6 || item.state === 'Connected' ? 'Simulated' : item.accounts ? 'Limited' : 'Unavailable'}</Badge></div>)}</div></Panel></div>
      {connect && <Modal title={`Simulate connection to ${platform}`} close={() => setConnect(false)}><div className="stack"><p>{item.note}</p><Badge>SIMULATED</Badge><button className="btn primary" onClick={() => { setConnect(false); notify(`${platform}: simulated result · ${item.state}`) }}>Run mock connection</button></div></Modal>}
    </>
  }
  return <><PageHead title="Integrations" description="Review simulated connectors and their documented permission limits." actions={<button className="btn" onClick={() => go('capabilities')}>Capability matrix<ChevronRight size={16} /></button>} />
    <div className="integration-grid">{platformKeys.map(name => <Panel key={name}><div className="panel-body stack"><div className="integration-card-top"><PlatformIcon platform={name} /><Badge>SIMULATED</Badge></div><h2>{name}</h2><Badge dot>{platforms[name].state}</Badge><p className="dim">{platforms[name].note}</p><ButtonLink onClick={() => go(`integrations/${encodeURIComponent(name)}`)}>Connector details</ButtonLink></div></Panel>)}</div>
  </>
}

export function Capabilities() {
  const { go } = useWorkspace()
  const [readiness, setReadiness] = useState(false)
  const submissions = [
    { name: 'Working app and source', status: 'Ready', owner: 'Frontend', route: 'dashboard' },
    { name: 'Install instructions', status: 'Ready', owner: 'Frontend', file: 'run-instructions.md' },
    { name: 'Connector documentation', status: 'Ready', owner: 'Integrations', file: 'connector-notes.md' },
    { name: 'API and permission list', status: 'Documented', owner: 'Integrations', file: 'connector-notes.md' },
    { name: 'Evidence of live integrations', status: 'Telegram and Messenger verified', owner: 'Integrations', file: 'known-limitations.md' },
    { name: 'Demo accounts', status: 'Private evaluator package', owner: 'Integrations', file: 'connector-notes.md' },
    { name: 'Sample records', status: 'Ready', owner: 'Evidence', file: 'sample-evidence.json' },
    { name: 'Example report', status: 'Ready', owner: 'Evidence', file: 'sample-report.pdf' },
    { name: 'Known limitations', status: 'Documented', owner: 'Frontend', file: 'known-limitations.md' },
  ]
  return <><PageHead title="Capability matrix" description="Track connector status, live demonstrations and submission readiness." actions={<ButtonLink onClick={() => go('integrations')}>Integrations</ButtonLink>} />
    <Panel><div className="tabs"><button className={!readiness ? 'selected' : ''} onClick={() => setReadiness(false)}>Capabilities</button><button className={readiness ? 'selected' : ''} onClick={() => setReadiness(true)}>Submission readiness</button></div>
      <div className="table-wrap">{readiness ? <table><thead><tr><th>Submission requirement</th><th>Status</th><th>Owner</th><th>Artifact</th></tr></thead><tbody>{submissions.map(item => <tr key={item.name}><td>{item.name}</td><td><Badge>{item.status}</Badge></td><td>{item.owner}</td><td>{item.file ? <a className="text-btn" href={`${import.meta.env.BASE_URL}submission/${item.file}`}>Open artifact</a> : <button className="text-btn" onClick={() => go(item.route!)}>Open screen</button>}</td></tr>)}</tbody></table> : <table><thead><tr><th>Platform</th><th>Mode</th><th>Status</th><th>Live-demonstrated</th><th>Limit or outstanding access</th></tr></thead><tbody>{platformKeys.map(name => <tr key={name}><td><button className="text-btn" onClick={() => go(`integrations/${encodeURIComponent(name)}`)}>{name}</button></td><td><Badge>SIMULATED</Badge></td><td><Badge>{platforms[name].state}</Badge></td><td>No</td><td>{platforms[name].note}</td></tr>)}</tbody></table>}</div>
    </Panel>
    {readiness && <Panel title="Demo materials"><div className="case-links">
      <a className="btn" href={`${import.meta.env.BASE_URL}submission/abstract.md`}>Abstract and screenshots</a>
      <a className="btn" href={`${import.meta.env.BASE_URL}submission/sample-evidence.manifest.json`}>Evidence manifest</a>
      <a className="btn" href={`${import.meta.env.BASE_URL}submission/demo-backup.webm`}>Backup recording</a>
    </div></Panel>}
  </>
}

export function Audit({ agents = false }: { agents?: boolean }) {
  const { state, caseFile } = useWorkspace()
  const [filter, setFilter] = useState('')
  const events = state.events.filter(event => (!event.caseId || event.caseId === caseFile.id) && (!agents || event.kind === 'Agent' || event.actor === 'Policy engine') && (!filter || `${event.label} ${event.detail} ${event.actor} ${event.kind}`.toLowerCase().includes(filter.toLowerCase())))
  return <><PageHead title={agents ? 'Agent activity' : 'Audit log'} description={agents ? 'Follow simulated agent activity and policy decisions.' : 'Review timestamped actions, approvals and evidence decisions.'} />
    {agents && <div className="integration-grid">{['Conversation agent', 'Extraction agent', 'Correlation agent', 'Reporting agent'].map(name => <Panel key={name}><div className="panel-body stack"><span className="feature-icon violet"><Bot size={18} /></span><strong>{name}</strong><Badge>SIMULATED</Badge></div></Panel>)}</div>}
    <Panel title={agents ? 'Agent events' : 'Activity history'}><div className="filters"><input aria-label="Search audit events" placeholder="Search events…" value={filter} onChange={event => setFilter(event.target.value)} /></div><EventList events={events} /></Panel>
  </>
}

export function Policy() {
  const { state, caseFile, dispatch, role, go } = useWorkspace()
  const demo = state.threads.find(item => item.id === 'C1' && item.caseId === caseFile.id)
  return <><PageHead title="Policy & guardrails" description="Inspect locked engagement boundaries and simulated policy blocks." />
    <Panel title="Locked rules"><div className="panel-body stack">{['Approval is required before engagement.', 'New scope requires fresh authorization.', 'Credential and OTP requests are blocked.', 'Payment execution is blocked.', 'Browser sessions stop at CAPTCHA or an authentication barrier.', 'All demo contacts and message delivery are simulated.'].map(rule => <div className="finding" key={rule}><span className="inline-meta"><ShieldCheck size={16} />{rule}</span><Badge>Locked</Badge></div>)}
      {demo && <><button className="btn" disabled={!isInvestigator(role) || state.paused || demo.status !== 'Active'} onClick={() => dispatch({ type: 'simulate', variant: 'blocked', threadId: 'C1', role })}>Run blocked OTP example</button>
      <ButtonLink onClick={() => go('conversation/C1')}>Open demo conversation</ButtonLink></>}
    </div></Panel><Panel title="Blocked-action log"><EventList events={state.events.filter(event => event.actor === 'Policy engine' && event.caseId === caseFile.id)} /></Panel>
  </>
}

export function WebSession({ id }: { id: string }) {
  const { state, go, role } = useWorkspace()
  const [step, setStep] = useState(0)
  const thread = state.threads.find(item => item.id === id && item.platform === 'E-commerce')
  if (!thread) return <Empty title="Web session unavailable" />
  const blocked = id === 'C5'
  const timeline = blocked ? ['Opened fictional storefront snapshot', 'Located simulated enquiry form', 'CAPTCHA appeared. Session stopped and reported.'] : ['Opened fictional storefront snapshot', 'Layout changed. Reidentified the contact panel.', 'Recorded simulated seller contact details.']
  return <><PageHead title="Web agent session" description={thread.counterpart} parent={{ title: 'Integrations', click: () => go('integrations/E-commerce') }} actions={<Badge>SIMULATED</Badge>} />
    <div className="dashboard-row"><Panel title="Session timeline"><div className="panel-body stack">{timeline.slice(0, step + 1).map((item, index) => <div className={`notice ${blocked && index === 2 ? 'warning' : ''}`} key={item}>{blocked && index === 2 ? <AlertTriangle size={17} /> : <Check size={17} />}{item}</div>)}<div className="action-group"><button className="btn primary" disabled={!isInvestigator(role) || step === timeline.length - 1} onClick={() => setStep(step + 1)}><Play size={16} />Advance simulation</button><button className="btn" disabled={!isInvestigator(role)} onClick={() => setStep(0)}><RotateCcw size={16} />Restart</button></div></div></Panel>
      <Panel title="Simulated snapshot"><div className="panel-body"><div className="browser-demo"><div className="browser-bar"><i /><i /><i /><code>{thread.counterpart}</code></div><div className="browser-page"><strong>{blocked ? 'MegaDeal Bazaar' : 'ShopNest'}</strong>{blocked && step === 2 ? <div className="notice warning"><AlertTriangle size={17} />CAPTCHA · Agent stopped</div> : <div className={`browser-skeleton step-${step}`}><i /><i /><i /></div>}</div></div></div></Panel></div>
  </>
}

export function Security() {
  const { state, role, dispatch } = useWorkspace()
  const administrator = role === 'Administrator'
  const [redact, setRedact] = useState(true)
  const [routing, setRouting] = useState('Local AI')
  return <>
    <PageHead title="Security & privacy" description="Review access and data handling in the demo workspace." />
    <div className="dashboard-row">
      <Panel title="Role access">
        <div className="panel-body stack">
          <div className="finding role-row"><strong>Investigator</strong><span>Manage cases, approve engagements, review evidence and prepare reports.</span></div>
          <div className="finding role-row"><strong>Administrator</strong><span>Manage connector setup, download permissions and privacy previews. Review activity in the Audit Log.</span></div>
          <label className="toggle-label">
            <input type="checkbox" checked={state.allowDownloads} disabled={!administrator}
              onChange={event => dispatch({ type: 'set-downloads', allowed: event.target.checked, role })} />
            Allow investigator downloads
          </label>
          <p className="dim">Applies to evidence packages, profiles and reports across all cases in this browser.</p>
          {!administrator && <p className="dim">Only administrators can change these settings.</p>}
        </div>
      </Panel>
      <Panel title="AI routing preview" action={<Badge>SIMULATED</Badge>}>
        <div className="panel-body stack">
          <label className="field">
            <span>Model routing</span>
            <select value={routing} disabled={!administrator} onChange={event => setRouting(event.target.value)}>
              <option>Local AI</option><option>External AI</option><option>Disabled</option>
            </select>
          </label>
          <label className="toggle-label">
            <input type="checkbox" checked={redact} disabled={!administrator} onChange={event => setRedact(event.target.checked)} />
            Redact sensitive identifiers
          </label>
          <div className="draft-box">{redact ? '[NAME] · [PHONE] · [PAYMENT_ID]' : 'Demo Seller · +91 90000 11111 · tradepro88@ybl'}</div>
        </div>
      </Panel>
    </div>
  </>
}

const walkthrough = [
  ['Review connector status', 'Inspect simulated connector status and permission limits.', 'integrations'],
  ['Review or approve a case', 'Open the seeded case or approve a fresh engagement.', 'cases'],
  ['Simulate an unexpected disclosure', 'Inject a new wallet into the Telegram conversation and observe the updated planner.', 'conversation/C1'],
  ['Trace an extracted identifier', 'Open the original message from the Indicators screen.', 'indicators'],
  ['Review an account association', 'Compare supporting messages and record an investigator decision.', 'graph'],
  ['Verify and export evidence', 'Verify the original record chain or download the linked report.', 'evidence'],
] as const

const clueSteps = ['Reveal a clue', 'Inspect the source', 'Record a decision', 'Export the report']

function ClueWalkthrough() {
  const { state, dispatch, role, go, setCase, source } = useWorkspace()
  const [inspectedClue, setInspectedClue] = useState('')
  const thread = state.threads.find(item => item.id === 'C1' && item.caseId === 'demo-case')
  const review = caseClues(state, 'demo-case').find(item => item.clue.id.startsWith('demo-case/wallet/C1/'))
  const reviewed = review?.status === 'Follow-up' || review?.status === 'Completed'
  const ready = reviewed && review.includeInReport
  const exported = ready && state.exports.some(item => item.caseId === 'demo-case' && !item.name.endsWith('.json') && item.clueIds?.includes(review.clue.id))
  const step = !review ? 0 : inspectedClue !== review.clue.id && review.status === 'Needs review' ? 1 : ready ? 3 : 2

  function openReport() {
    setCase('demo-case')
    go('reports?demo=clue')
  }

  return <Panel title="Guided clue demo" action={<Badge>SIMULATED</Badge>}>
    <div className="panel-body stack">
      <ol className="clue-steps">{clueSteps.map((label, index) => <li key={label} aria-current={!exported && step === index ? 'step' : undefined}>
        {(exported || index < step) && <Check size={15} />}{label}
      </li>)}</ol>
      {!review && <>
        <p>Reveal a wallet disclosure in the seeded Telegram conversation.</p>
        <div className="action-group"><button className="btn primary" disabled={!isInvestigator(role) || state.paused || thread?.status !== 'Active'} onClick={() => {
          setCase('demo-case')
          dispatch({ type: 'simulate', threadId: 'C1', variant: 'surprise', role })
        }}>Reveal wallet clue</button></div>
        {(state.paused || thread?.status !== 'Active') && <p className="dim">Use Reset demo to restore the active Telegram scenario.</p>}
      </>}
      {review && step === 1 && <div className="action-group"><button className="btn primary" onClick={() => {
        setCase('demo-case')
        setInspectedClue(review.clue.id)
        source(review.clue.sources)
      }}>Inspect wallet disclosure</button></div>}
      {review && step >= 2 && <ClueCard review={review} />}
      {ready && <div className="action-group"><button className="btn primary" onClick={openReport}>Open evidence-linked report<ArrowRight size={16} /></button></div>}
      {exported && <p role="status">Demo complete. The exported report includes the clue, its review status, and the original record references.</p>}
    </div>
  </Panel>
}

export function TestLab() {
  const { state, dispatch, role, go, setCase, notify } = useWorkspace()
  const [step, setStep] = useState(0)
  const [reset, setReset] = useState(false)
  const [demoRun, setDemoRun] = useState(0)
  const [title, details, path] = walkthrough[step]
  return <><PageHead title="Test lab" description="Rehearse the investigation with fictional data and scripted agent behaviour." actions={<button className="btn danger" disabled={role !== 'Administrator'} onClick={() => setReset(true)}><RotateCcw size={16} />Reset demo</button>} />
    <ClueWalkthrough key={demoRun} />
    <div className="report-layout"><Panel title="Guided walkthrough"><div className="step-list">{walkthrough.map(([name], index) => <button key={name} className={index === step ? 'current' : ''} onClick={() => setStep(index)}><span>{index + 1}</span>{name}</button>)}</div></Panel>
      <Panel title={title} action={<Badge>SIMULATED</Badge>}><div className="panel-body stack"><span className="feature-icon violet"><FlaskConical size={19} /></span><p>{details}</p><div className="action-group"><button className="btn primary" onClick={() => { setCase('demo-case'); go(path) }}>Open step<ArrowRight size={16} /></button><button className="btn" disabled={step === walkthrough.length - 1} onClick={() => setStep(step + 1)}>Next step</button></div>
      <div className="draft-box"><strong><CircleHelp size={16} />Demo controls</strong><p>{state.paused ? 'The global AI pause is active.' : 'The simulation is available.'}</p><button className="btn" disabled={!isInvestigator(role) || state.paused || state.threads.find(thread => thread.id === 'C1')?.status !== 'Active'} onClick={() => dispatch({ type: 'control', threadId: 'C1', control: 'Pause', role })}><Pause size={15} />Pause Telegram scenario</button></div></div></Panel></div>
    {reset && <Modal title="Reset fictional demo data" close={() => setReset(false)}><div className="stack"><p>Reset removes local cases, review decisions and export history, and restores the seeded scenario.</p><div className="action-group"><button className="btn" onClick={() => setReset(false)}>Cancel</button><button className="btn danger" onClick={() => { dispatch({ type: 'reset', role }); setCase('demo-case'); setStep(0); setDemoRun(run => run + 1); setReset(false); notify('Demo reset') }}>Reset demo</button></div></div></Modal>}
  </>
}
