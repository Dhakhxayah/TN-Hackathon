import { useEffect, useMemo, useState } from 'react'
import { AlertTriangle, Check, Download, FileDown, FileText, Fingerprint, GitFork, LockKeyhole, RotateCcw, ShieldCheck } from 'lucide-react'
import { buildChain, consolidate, download, generateExport, reportData } from './evidence'
import type { Format } from './evidence'
import { formatDate, formatTime } from './model'
import type { Association, Thread } from './model'
import { canReview } from './store'
import { Badge, ButtonLink, Empty, Modal, PageHead, Panel, PlatformIcon, SourceButton, useWorkspace } from './ui'

export function CasePicker() {
  const { state, caseFile, setCase } = useWorkspace()
  return <select aria-label="Investigation case" value={caseFile.id} onChange={event => setCase(event.target.value)}>{state.cases.map(item => <option value={item.id} key={item.id}>{item.ref}</option>)}</select>
}

export function Indicators() {
  const { state, caseFile, dispatch, role } = useWorkspace()
  const [query, setQuery] = useState('')
  const [filter, setFilter] = useState('')
  const [note, setNote] = useState<{ threadId: string; indicatorId: string; review: 'Pending' | 'Accepted' | 'Rejected'; text: string } | null>(null)
  const rows = state.threads.filter(thread => thread.caseId === caseFile.id).flatMap(thread => thread.indicators.map(item => ({ item, thread })))
    .filter(({ item }) => (!filter || item.review === filter) && `${item.type} ${item.value}`.toLowerCase().includes(query.toLowerCase()))
  return <><PageHead title="Indicators" description="Review extracted identifiers against their original messages." actions={<CasePicker />} />
    <Panel><div className="filters"><input aria-label="Search indicators" placeholder="Search identifiers…" value={query} onChange={event => setQuery(event.target.value)} /><select aria-label="Verification state" value={filter} onChange={event => setFilter(event.target.value)}><option value="">All verification states</option><option>Pending</option><option>Accepted</option><option>Rejected</option></select></div>
      {rows.length ? <div className="table-wrap"><table><thead><tr><th>Identifier</th><th>Class</th><th>Platform</th><th>Verification</th><th>Evidence</th><th>Review</th></tr></thead><tbody>{rows.map(({ item, thread }) => <tr key={item.id}>
        <td><strong>{item.value}</strong><small className="line dim">{item.type}{item.note && ` · ${item.note}`}</small></td><td><Badge>{item.classification}</Badge></td><td><span className="inline-meta"><PlatformIcon platform={thread.platform} small />{thread.platform}</span></td><td><Badge>{item.review}</Badge></td>
        <td><SourceButton ids={item.sources} title={item.value} /></td><td><div className="action-group"><button className="btn small-btn" disabled={!canReview(role) || item.review === 'Accepted'} onClick={() => dispatch({ type: 'indicator', threadId: thread.id, indicatorId: item.id, review: 'Accepted', role })}>Accept</button><button className="btn small-btn" disabled={!canReview(role) || item.review === 'Rejected'} onClick={() => dispatch({ type: 'indicator', threadId: thread.id, indicatorId: item.id, review: 'Rejected', role })}>Reject</button><button className="btn small-btn" disabled={!canReview(role)} onClick={() => setNote({ threadId: thread.id, indicatorId: item.id, review: item.review, text: item.note ?? '' })}>Annotate</button></div></td>
      </tr>)}</tbody></table></div> : <Empty title="No matching indicators" />}</Panel>
    {note && <Modal title="Annotate indicator" close={() => setNote(null)}><form className="stack" onSubmit={event => { event.preventDefault(); dispatch({ type: 'indicator', threadId: note.threadId, indicatorId: note.indicatorId, review: note.review, role, note: note.text.trim() }); setNote(null) }}><label className="field"><span>Investigator note</span><textarea rows={4} value={note.text} onChange={event => setNote({ ...note, text: event.target.value })} /></label><button className="btn primary">Save annotation</button></form></Modal>}
  </>
}

export function Graph() {
  const { state, caseFile, dispatch, role, go } = useWorkspace()
  const matches = state.associations.filter(item => item.caseId === caseFile.id || item.threadIds.some(id => state.threads.find(thread => thread.id === id)?.caseId === caseFile.id))
  const [selected, setSelected] = useState('')
  const [decision, setDecision] = useState('')
  const filtered = matches.filter(item => !decision || item.decision === decision)
  const match = filtered.find(item => item.id === selected) ?? filtered[0]
  const accounts = match?.threadIds.map(id => state.threads.find(thread => thread.id === id)) ?? []
  const update = (value: Association['decision']) => match && dispatch({ type: 'association', associationId: match.id, decision: value, role })
  return <><PageHead title="Intelligence graph" description="Trace relationships between accounts to their supporting evidence." actions={<CasePicker />} />
    <div className="notice warning"><AlertTriangle size={17} />A shared indicator does not mean the accounts belong to the same person.</div>
    <div className="graph-layout">
      <Panel title="Account relationships" description={caseFile.ref} action={<Badge>{`${filtered.length} associations`}</Badge>}>
        {match ? <div className="graph-canvas"><div className="graph-edge" /><div className="graph-nodes">
          {accounts[0] && <GraphNode thread={accounts[0]} open={() => go(`conversation/${accounts[0]?.id}`)} />}
          <div className="graph-link"><GitFork size={19} /><strong>{match.value}</strong><Badge>{match.tier}</Badge></div>
          {accounts[1] && <GraphNode thread={accounts[1]} open={() => go(`conversation/${accounts[1]?.id}`)} />}
        </div></div> : <Empty title="No account relationships to show" />}
        {match && <div className="panel-body stack"><strong>Why linked</strong><p>{match.label}. The indicated value appears in the linked source records.</p><SourceButton ids={match.sources} title={match.value}>Compare original messages</SourceButton><div className="action-group"><button className="btn primary" disabled={!canReview(role) || match.decision === 'Approved'} onClick={() => update('Approved')}><Check size={16} />Approve association</button><button className="btn" disabled={!canReview(role) || match.decision === 'Needs evidence'} onClick={() => update('Needs evidence')}>Needs evidence</button><button className="btn danger" disabled={!canReview(role) || match.decision === 'Rejected'} onClick={() => update('Rejected')}>Reject</button></div></div>}
      </Panel>
      <Panel title="Suggestion queue" action={<select aria-label="Association decision" value={decision} onChange={event => setDecision(event.target.value)}><option value="">All decisions</option><option>Pending</option><option>Approved</option><option>Rejected</option><option>Needs evidence</option></select>}>
        {filtered.length ? <div className="match-list">{filtered.map(item => <button key={item.id} className={`match-choice ${item.id === match?.id ? 'current' : ''}`} onClick={() => setSelected(item.id)}><strong>{item.label}</strong><span>{item.value}</span><span className="inline-meta"><Badge>{item.tier}</Badge><Badge>{item.decision}</Badge></span></button>)}</div> : <Empty title="No matches in this view" />}
      </Panel>
    </div>
  </>
}

function GraphNode({ thread, open }: { thread: Thread; open: () => void }) {
  return <button className="graph-node" onClick={open}><PlatformIcon platform={thread.platform} /><strong>{thread.counterpart}</strong><small>{thread.platform}</small></button>
}

export function Evidence({ threadId }: { threadId?: string }) {
  const { state, caseFile, role, dispatch, go, notify } = useWorkspace()
  const messages = useMemo(() => reportData(state, caseFile, true, threadId).messages, [state.threads, caseFile, threadId])
  const [chain, setChain] = useState<Awaited<ReturnType<typeof buildChain>>>([])
  const [verification, setVerification] = useState('')
  const [tampered, setTampered] = useState(false)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  useEffect(() => {
    let cancelled = false
    setChain([]); setTampered(false); setVerification(''); setError('')
    buildChain(messages).then(result => { if (!cancelled) setChain(result) }).catch(error => { if (!cancelled) setError(String(error.message ?? error)) })
    return () => { cancelled = true }
  }, [messages])
  async function verify() {
    setBusy(true)
    try {
      const candidate = tampered ? messages.map((item, index) => index === 0 ? { ...item, body: item.body + ' [demo alteration]' } : item) : messages
      const check = await buildChain(candidate)
      setVerification(check.length === chain.length && check.every((item, index) => item.hash === chain[index].hash) ? 'Verified' : 'Tamper detected')
    } catch (error) { setError(String(error)) }
    finally { setBusy(false) }
  }
  async function exportPackage() {
    setBusy(true)
    try {
      const { item, blob } = await generateExport(state, caseFile, 'JSON', true, threadId)
      download(blob, item.name)
      const manifest = { mode: 'SIMULATED', case: caseFile.ref, file: item.name, sha256: item.hash, bytes: item.size, exportedAt: item.at }
      download(new Blob([JSON.stringify(manifest, null, 2)], { type: 'application/json' }), item.name.replace('.json', '.manifest.json'))
      dispatch({ type: 'export', file: item, role })
      notify('Evidence package and manifest downloaded')
    } catch (error) { setError(String(error)) }
    finally { setBusy(false) }
  }
  const failures = state.threads.filter(item => item.caseId === caseFile.id && (!threadId || item.id === threadId)).flatMap(item => [...item.flags, ...item.messages.filter(message => message.delivery === 'Failed').map(message => message.body)])
  return <><PageHead title="Evidence vault" description="Inspect original records and verify the integrity of the evidence chain." actions={<><CasePicker /><button className="btn primary" disabled={busy || !messages.length} onClick={exportPackage}><Download size={17} />Export evidence</button></>} />
    <Panel title="Evidence integrity" description={`${messages.length} original records in scope`} action={verification ? <Badge dot>{verification}</Badge> : <span className="inline-meta dim"><LockKeyhole size={15} />Read-only originals</span>}>
      <div className="panel-body stack">
        <div className="action-group"><button className="btn primary" disabled={busy || !chain.length} onClick={verify}><ShieldCheck size={16} />Verify integrity</button><button className="btn" disabled={busy || !chain.length || tampered} onClick={() => { setTampered(true); setVerification('') }}><AlertTriangle size={16} />Simulate tampering</button><button className="btn" disabled={!tampered || busy} onClick={() => { setTampered(false); setVerification('') }}><RotateCcw size={16} />Reset tamper demo</button><ButtonLink onClick={() => go('reports')}>Report exports</ButtonLink></div>
        {tampered && <div className="notice warning"><AlertTriangle size={17} />The test copy contains a modified record. Verify integrity to check the chain.</div>}
        {error && <p className="form-error" role="alert">{error}</p>}
        {verification && <p className="dim" role="status">{verification === 'Verified' ? 'The records match the baseline SHA-256 chain.' : 'The modified test copy failed SHA-256 verification.'}</p>}
      </div>
      {chain.length ? <div className="table-wrap"><table><thead><tr><th>Original record</th><th>Timestamp</th><th>SHA-256</th><th>Previous hash</th></tr></thead><tbody>{chain.map((entry, index) => <tr key={entry.id}><td><SourceButton ids={[entry.id]}>{entry.id}</SourceButton></td><td>{formatDate(messages[index].at)} · {formatTime(messages[index].at)}</td><td><code title={entry.hash}>{entry.hash.slice(0, 16)}…</code></td><td><code title={entry.previous}>{entry.previous.slice(0, 16)}…</code></td></tr>)}</tbody></table></div> : <Empty title="No evidence records available" />}
    </Panel>
    {!!failures.length && <Panel title="Failures and blocked actions"><div className="panel-body stack">{failures.map((item, index) => <div className="notice warning" key={index}><AlertTriangle size={16} />{item}</div>)}</div></Panel>}
    <ExportHistory />
  </>
}

function ExportHistory() {
  const { state, caseFile } = useWorkspace()
  const files = state.exports.filter(item => item.caseId === caseFile.id)
  return <Panel title="Export history" description="SHA-256 is computed from the downloaded file bytes.">
    {files.length ? <div className="table-wrap"><table><thead><tr><th>File</th><th>Export time</th><th>Size</th><th>SHA-256</th></tr></thead><tbody>{files.map(item => <tr key={item.id}><td><span className="inline-meta"><FileText size={16} />{item.name}</span></td><td>{new Date(item.at).toLocaleString()}</td><td>{item.size.toLocaleString()} bytes</td><td><code className="hash-full">{item.hash}</code></td></tr>)}</tbody></table></div> : <Empty title="No files exported for this case" />}
  </Panel>
}

export function Reports({ threadId }: { threadId?: string }) {
  const { state, caseFile, dispatch, role, notify } = useWorkspace()
  const [includePending, setIncludePending] = useState(true)
  const [busy, setBusy] = useState<Format | null>(null)
  const [error, setError] = useState('')
  const sections = consolidate(state, caseFile, includePending, threadId)
  const data = reportData(state, caseFile, includePending, threadId)
  async function generate(format: Format) {
    setBusy(format); setError('')
    try {
      const { item, blob } = await generateExport(state, caseFile, format, includePending, threadId)
      download(blob, item.name)
      dispatch({ type: 'export', file: item, role })
      notify(`${format} downloaded and hashed`)
    } catch (error) { setError(String(error)) }
    finally { setBusy(null) }
  }
  return <><PageHead title="Reports & exports" description="Build an evidence-linked case report and download structured records." actions={<CasePicker />} />
    <div className="report-layout">
      <Panel title="Export options"><div className="panel-body stack"><div><small>Case</small><p>{caseFile.ref}</p></div><label className="toggle-label"><input type="checkbox" checked={includePending} onChange={event => setIncludePending(event.target.checked)} />Include unverified findings</label>
        <div className="export-buttons">{(['PDF', 'CSV', 'XLSX'] as const).map(format => <button disabled={busy !== null} className={`btn ${format === 'PDF' ? 'primary' : ''}`} key={format} onClick={() => generate(format)}><FileDown size={17} />{busy === format ? `Preparing ${format}…` : `Download ${format}`}</button>)}</div>{error && <p role="alert" className="form-error">{error}</p>}
      </div></Panel>
      <Panel title="Report preview" action={<Badge>SIMULATED</Badge>}><div className="report-preview">{sections.map(section => <section key={section.title}><h3>{section.title}</h3>{section.lines.length ? <ul>{section.lines.map((line, index) => <li key={index}>{line}</li>)}</ul> : <p className="dim">No records in scope.</p>}
        {section.title === 'Supporting messages and evidence references' && <SourceButton ids={data.messages.map(item => item.id)}>Review original records</SourceButton>}</section>)}</div></Panel>
    </div>
    <ExportHistory />
  </>
}

export function Profiles({ fraud = false }: { fraud?: boolean }) {
  const { state, caseFile, dispatch, role, go } = useWorkspace()
  const threads = state.threads.filter(item => item.caseId === caseFile.id)
  const [selected, setSelected] = useState('')
  const thread = threads.find(item => item.id === selected) ?? threads[0]
  const review = thread ? state.fraudReviews[thread.id] ?? 'Pending' : 'Pending'
  const categories = thread?.indicators.filter(item => item.type === 'Location' || item.type === 'Associate') ?? []
  return <><PageHead title={fraud ? 'Fraud analysis' : 'Account profiles'} description={fraud ? 'Review suggested patterns and the evidence behind them.' : 'Review source-linked insights for accounts in the selected case.'} actions={<CasePicker />} />
    {!thread ? <Panel><Empty title="No accounts in this case" /></Panel> : <div className="report-layout">
      <Panel title="Accounts"><div className="match-list">{threads.map(item => <button key={item.id} className={`match-choice ${item.id === thread.id ? 'current' : ''}`} onClick={() => setSelected(item.id)}><span className="inline-meta"><PlatformIcon platform={item.platform} small /><strong>{item.counterpart}</strong></span><span>{item.platform}</span></button>)}</div></Panel>
      <Panel title={fraud ? 'Suggested fraud classification' : thread.counterpart} action={<Badge>{review}</Badge>}>
        <div className="panel-body stack">
          <div className="notice"><Fingerprint size={17} />Account profile findings require investigator verification.</div>
          <div><small>Suspected category</small><p>{caseFile.category}</p></div>
          <div><small>Observed behaviour</small><p>{thread.indicators.some(item => ['UPI ID', 'Wallet', 'Bank account'].includes(item.type)) ? 'Payment reference disclosed in a simulated conversation.' : 'Review the original messages for behaviour relevant to the case.'}</p></div>
          {categories.map(item => <div className="finding" key={item.id}><SourceButton ids={item.sources} title={item.value}>{item.type}: {item.value}</SourceButton><Badge>{item.review}</Badge></div>)}
          {!fraud && thread.indicators.filter(item => !categories.includes(item)).map(item => <div className="finding" key={item.id}><SourceButton ids={item.sources} title={item.value}>{item.type}: {item.value}</SourceButton><Badge>{item.review}</Badge></div>)}
          <SourceButton ids={thread.messages.filter(item => item.author === 'Counterpart').map(item => item.id)}>Review supporting messages</SourceButton>
          <div className="action-group">{(['Accepted', 'Rejected'] as const).map(value => <button className={`btn ${value === 'Accepted' ? 'primary' : ''}`} key={value} disabled={!canReview(role) || value === review || !thread.messages.length} onClick={() => dispatch({ type: 'fraud', threadId: thread.id, review: value, role })}>{value === 'Accepted' ? 'Accept assessment' : 'Reject assessment'}</button>)}
            <ButtonLink onClick={() => go(fraud ? 'profiles' : 'graph')}>{fraud ? 'Account profiles' : 'View associations'}</ButtonLink></div>
        </div>
      </Panel>
    </div>}
  </>
}
