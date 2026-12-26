import { useEffect, useMemo, useState } from 'react'
import { AlertTriangle, Check, Download, FileDown, FileText, Fingerprint, GitFork, LockKeyhole, RotateCcw, ShieldCheck } from 'lucide-react'
import { buildChain, consolidate, download, evidenceMessages, generateExport, reportData } from './evidence'
import { liveExport, liveRequest } from './liveApi'
import type { Format } from './evidence'
import { caseAssociations, formatDate, formatTime, isLocalChannel, platforms } from './model'
import type { Association, Thread, Verification } from './model'
import { accountProfile } from './profile'
import type { ProfileFinding } from './profile'
import ReportPreview from './ReportPreview'
import { canDownload, isInvestigator } from './store'
import { Badge, ButtonLink, Empty, EventList, Modal, PageHead, Panel, PlatformIcon, SourceButton, useWorkspace } from './ui'

export function Indicators() {
  const { state, caseFile, dispatch, role } = useWorkspace()
  const [query, setQuery] = useState('')
  const [filter, setFilter] = useState('')
  const [note, setNote] = useState<{ threadId: string; indicatorId: string; review: Verification; text: string; value?: string } | null>(null)
  const rows = state.threads.filter(thread => thread.caseId === caseFile.id).flatMap(thread => thread.indicators.map(item => ({ item, thread })))
    .filter(({ item }) => (!filter || item.review === filter) && `${item.type} ${item.value}`.toLowerCase().includes(query.toLowerCase()))
  return <><PageHead title="Indicators" description="Review extracted identifiers against their original messages." />
    <Panel><div className="filters"><input aria-label="Search indicators" placeholder="Search identifiers…" value={query} onChange={event => setQuery(event.target.value)} /><select aria-label="Verification state" value={filter} onChange={event => setFilter(event.target.value)}><option value="">All verification states</option><option>Pending</option><option>Accepted</option><option>Rejected</option></select></div>
      {rows.length ? <div className="table-wrap"><table><thead><tr><th>Identifier</th><th>Class</th><th>Platform</th><th>Verification</th><th>Evidence</th><th>Review</th></tr></thead><tbody>{rows.map(({ item, thread }) => <tr key={item.id}>
        <td><strong>{item.value}</strong><small className="line dim">{item.type}{item.corrected && ' · Corrected by investigator'}{item.note && ` · ${item.note}`}</small></td><td><Badge>{item.classification}</Badge></td><td><span className="inline-meta"><PlatformIcon platform={thread.platform} small />{thread.platform}</span></td><td><Badge>{item.review}</Badge></td>
        <td><SourceButton ids={item.sources} title={item.value} /></td><td><div className="action-group"><button className="btn small-btn" disabled={!isInvestigator(role) || item.review === 'Accepted'} onClick={() => dispatch({ type: 'indicator', threadId: thread.id, indicatorId: item.id, review: 'Accepted', role })}>Accept</button><button className="btn small-btn" disabled={!isInvestigator(role) || item.review === 'Rejected'} onClick={() => dispatch({ type: 'indicator', threadId: thread.id, indicatorId: item.id, review: 'Rejected', role })}>Reject</button><button className="btn small-btn" disabled={!isInvestigator(role)} onClick={() => setNote({ threadId: thread.id, indicatorId: item.id, review: item.review, text: item.note ?? '' })}>Annotate</button>
        <button className="btn small-btn" disabled={!isInvestigator(role)} onClick={() => setNote({ threadId: thread.id, indicatorId: item.id, review: item.review, text: item.note ?? '', value: item.value })}>Correct</button></div></td>
      </tr>)}</tbody></table></div> : <Empty title="No matching indicators" />}</Panel>
    {note && <Modal title={note.value === undefined ? "Annotate indicator" : "Correct indicator"} close={() => setNote(null)}><form className="stack" onSubmit={event => { event.preventDefault(); dispatch({ type: 'indicator', threadId: note.threadId, indicatorId: note.indicatorId, review: note.review, role, value: note.value, note: note.text.trim() }); setNote(null) }}>{note.value !== undefined && <label className="field"><span>Corrected value</span><input required maxLength={256} value={note.value} onChange={event => setNote({ ...note, value: event.target.value })} /></label>}<label className="field"><span>Investigator note</span><textarea rows={4} value={note.text} onChange={event => setNote({ ...note, text: event.target.value })} /></label><button className="btn primary">{note.value === undefined ? "Save annotation" : "Save correction"}</button></form></Modal>}
  </>
}

export function Graph() {
  const { state, caseFile, dispatch, role, go } = useWorkspace()
  const [importing, setImporting] = useState(false)
  const [batch, setBatch] = useState(false)
  const [importError, setImportError] = useState('')
  const [saving, setSaving] = useState(false)
  const matches = caseAssociations(state, caseFile.id)
  const [selected, setSelected] = useState('')
  const [decision, setDecision] = useState('')
  const [showWeak, setShowWeak] = useState(false)
  const [review, setReview] = useState<{ id: string; decision: Association['decision'] } | null>(null)
  const [reason, setReason] = useState('')
  const filtered = matches.filter(item => (showWeak || item.tier !== 'Weak') && (!decision || item.decision === decision))
  const match = filtered.find(item => item.id === selected) ?? filtered[0]
  const accounts = match?.threadIds.map(id => state.threads.find(thread => thread.id === id)) ?? []
  function update(value: Association['decision']) {
    if (!match) return
    setReason('')
    setReview({ id: match.id, decision: value })
  }
  return <><PageHead title="Intelligence graph" description="Trace relationships between accounts to their supporting evidence."
    actions={caseFile.liveDemo && <button className="btn" onClick={() => { setImportError(''); setImporting(true) }}>Import prior record</button>} />
    <div className="notice warning"><AlertTriangle size={17} />A shared indicator does not mean the accounts belong to the same person.</div>
    <div className="graph-layout">
      <Panel title="Account relationships" action={<Badge>{`${filtered.length} associations`}</Badge>}>
        {match ? <div className="graph-canvas"><div className="graph-edge" /><div className="graph-nodes">
          {accounts[0] && <GraphNode thread={accounts[0]} open={() => go(`conversation/${accounts[0]?.id}`)} />}
          <div className="graph-link"><GitFork size={19} /><strong>{match.value}</strong><Badge>{match.tier}</Badge></div>
          {accounts[1] && <GraphNode thread={accounts[1]} open={() => go(`conversation/${accounts[1]?.id}`)} />}
        </div></div> : <Empty title="No account relationships to show" />}
        {match && <div className="panel-body stack"><strong>Why linked</strong><p>{match.label}. Compare both sources before deciding whether the accounts are associated.</p><SourceButton ids={match.sources} title={match.value}>Compare original messages</SourceButton><div className="action-group"><button className="btn primary" disabled={!isInvestigator(role) || match.decision === 'Approved'} onClick={() => update('Approved')}><Check size={16} />Approve association</button><button className="btn" disabled={!isInvestigator(role) || match.decision === 'Needs evidence'} onClick={() => update('Needs evidence')}>Needs more evidence</button><button className="btn danger" disabled={!isInvestigator(role) || match.decision === 'Rejected'} onClick={() => update('Rejected')}>Reject</button></div>{match.decision === 'Needs evidence' && <ButtonLink onClick={() => go(caseFile.liveDemo ? 'reports' : 'dashboard')}>View follow-up in clue queue</ButtonLink>}</div>}
      </Panel>
      <Panel title="Suggestion queue" action={<select aria-label="Association decision" value={decision} onChange={event => setDecision(event.target.value)}><option value="">All decisions</option><option>Pending</option><option>Approved</option><option>Rejected</option><option>Needs evidence</option></select>}>
        {matches.some(item => item.tier === 'Weak') && <div className="panel-body"><label className="toggle-label"><input type="checkbox" checked={showWeak} onChange={event => setShowWeak(event.target.checked)} />Show weak matches</label></div>}
        {filtered.length ? <div className="match-list">{filtered.map(item => <button key={item.id} className={`match-choice ${item.id === match?.id ? 'current' : ''}`} onClick={() => setSelected(item.id)}><strong>{item.label}</strong><span>{item.value}</span><span className="inline-meta"><Badge>{item.tier}</Badge><Badge>{item.decision}</Badge></span></button>)}</div> : <Empty title="No matches in this view" />}
      </Panel>
    </div>
    {importing && <Modal title="Import prior intelligence" close={() => setImporting(false)}>
      <form className="stack" onSubmit={async event => {
        event.preventDefault()
        const fields = new FormData(event.currentTarget)
        setSaving(true)
        try {
          const file = fields.get('records')
          if (file instanceof File && file.size > 512 * 1024) throw new Error('Choose a file smaller than 512 KB.')
          const input = file instanceof File ? { records: JSON.parse(await file.text()) } : Object.fromEntries(fields)
          await liveRequest('prior-record', { caseId: caseFile.id, ...input })
          setImporting(false)
        } catch (error) {
          setImportError((error as Error).message)
        } finally {
          setSaving(false)
        }
      }}>
        <p>Use an authorized, non-sensitive source. Matches require investigator review.</p>
        <label className="toggle-label"><input type="checkbox" checked={batch} onChange={event => { setBatch(event.target.checked); setImportError('') }} />Import a JSON file</label>
        {batch ? <>
          <label className="field">Prior records<input type="file" name="records" accept=".json,application/json" required /></label>
          <p>Use an array of up to 50 records. Each needs caseRef, source, platform and original.</p>
          <code>{'[{ "caseRef": "TEST-01", "source": "M1", "platform": "Telegram", "original": "Contact demo@example.test" }]'}</code>
        </> : <>
        <label className="field">Prior case reference<input name="caseRef" required maxLength={100} /></label>
        <label className="field">Source ID<input name="source" required maxLength={100} /></label>
        <label className="field">Platform<select name="platform">{Object.keys(platforms).map(name => <option key={name}>{name}</option>)}</select></label>
        <label className="field">Original message<textarea name="original" required maxLength={2000} rows={4} /></label>
        </>}
        {importError && <p role="alert">{importError}</p>}
        <button className="btn primary" disabled={saving}>Import and compare</button>
      </form>
    </Modal>}
    {!!state.priorRecords?.length && <Panel title="Imported intelligence"><div className="panel-body stack">
      {state.priorRecords.map(item => <details key={item.caseRef + '/' + item.source}>
        <summary>{item.caseRef} · {item.platform} · {item.source}</summary><p>{item.original}</p>
      </details>)}
    </div></Panel>}
    {!!state.archiveMatches?.length && <Panel title="Matches in prior records"><div className="panel-body stack">
      {state.archiveMatches.map(item => <details key={item.caseRef + '/' + item.sources.join('/') + item.label + item.value}>
        <summary>{item.caseRef} · {item.platform} · {item.label} · {item.value} · {item.tier}</summary>
        <p>{item.sources[1]} · {item.original}</p>
        <SourceButton ids={[item.sources[0]]} title={item.value}>View current message</SourceButton>
      </details>)}
    </div></Panel>}
    {review && <Modal title="Record association decision" close={() => setReview(null)}>
      <form className="stack" onSubmit={event => {
        event.preventDefault()
        if (!reason.trim()) return
        dispatch({ type: 'association', associationId: review.id, decision: review.decision, reason, role })
        setReview(null)
      }}>
        <Badge>{review.decision}</Badge>
        <label className="field"><span>Reason for decision</span><textarea rows={3} required value={reason} onChange={event => setReason(event.target.value)} /></label>
        <button className="btn primary" disabled={!reason.trim() || !isInvestigator(role)}>{review.decision === 'Needs evidence' ? 'Save and create follow-up' : 'Save decision'}</button>
      </form>
    </Modal>}
  </>
}

function GraphNode({ thread, open }: { thread: Thread; open: () => void }) {
  return <button className="graph-node" onClick={open}><PlatformIcon platform={thread.platform} /><strong>{thread.counterpart}</strong><small>{thread.platform}</small></button>
}

export function Evidence({ threadId }: { threadId?: string }) {
  const { state, caseFile, role, dispatch, go, notify } = useWorkspace()
  const threads = useMemo(() => state.threads.filter(item => item.caseId === caseFile.id && (!threadId || item.id === threadId)), [state.threads, caseFile.id, threadId])
  const messages = useMemo(() => evidenceMessages(threads), [threads])
  const [layer, setLayer] = useState('Original')
  const [chain, setChain] = useState<Awaited<ReturnType<typeof buildChain>>>([])
  const [verification, setVerification] = useState('')
  const [tampered, setTampered] = useState(false)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  useEffect(() => {
    let cancelled = false
    setChain([]); setTampered(false); setVerification(''); setError('')
    if (caseFile.liveDemo) {
      const entries = new Map(state.evidenceChain?.map(item => [item.id, item]))
      setChain(messages.flatMap(message => entries.get(message.id) ?? []))
      return
    }
    buildChain(messages).then(result => { if (!cancelled) setChain(result) }).catch(error => { if (!cancelled) setError(String(error.message ?? error)) })
    return () => { cancelled = true }
  }, [messages, caseFile.liveDemo, state.evidenceChain])
  async function verify() {
    setBusy(true)
    try {
      if (caseFile.liveDemo) {
        const response = await liveRequest('verify', { caseId: caseFile.id, simulate: tampered })
        const { valid } = await response.json()
        setVerification(valid ? 'Verified' : 'Tamper detected')
        return
      }
      const candidate = tampered ? messages.map((item, index) => index === 0 ? { ...item, body: item.body + ' [demo alteration]' } : item) : messages
      const check = await buildChain(candidate)
      setVerification(check.length === chain.length && check.every((item, index) => item.hash === chain[index].hash) ? 'Verified' : 'Tamper detected')
    } catch (error) { setError(String(error)) }
    finally { setBusy(false) }
  }
  async function exportPackage() {
    setBusy(true)
    try {
      const { item, blob } = caseFile.liveDemo
        ? await liveExport(caseFile.id, 'JSON', true, threadId)
        : await generateExport(state, caseFile, 'JSON', true, threadId)
      const { mode } = JSON.parse(await blob.text())
      download(blob, item.name)
      const manifest = { mode, case: caseFile.ref, file: item.name, sha256: item.hash, bytes: item.size, exportedAt: item.at }
      download(new Blob([JSON.stringify(manifest, null, 2)], { type: 'application/json' }), item.name.replace('.json', '.manifest.json'))
      if (!caseFile.liveDemo) dispatch({ type: 'export', file: item, role })
      notify('Evidence package and manifest downloaded')
    } catch (error) { setError(String(error)) }
    finally { setBusy(false) }
  }
  const failures = threads.flatMap(item => [...item.flags, ...item.messages.filter(message => message.delivery === 'Failed').map(message => message.body)])
  return <><PageHead title="Evidence vault" description="Inspect original records and verify the integrity of the evidence chain." actions={<button className="btn primary" disabled={busy || !messages.length || !canDownload(state, role)} onClick={exportPackage}><Download size={17} />Export evidence</button>} />
    <Panel title="Evidence integrity" description={`${messages.length} original records in scope${caseFile.liveDemo ? ' · Server verifies the full case chain' : ''}`} action={verification ? <Badge dot>{verification}</Badge> : <span className="inline-meta dim"><LockKeyhole size={15} />Read-only originals</span>}>
      <div className="panel-body stack">
        <div className="action-group"><button className="btn primary" disabled={busy || !chain.length} onClick={verify}><ShieldCheck size={16} />Verify integrity</button><button className="btn" disabled={busy || !chain.length || tampered} onClick={() => { setTampered(true); setVerification('') }}><AlertTriangle size={16} />Simulate tampering</button><button className="btn" disabled={!tampered || busy} onClick={() => { setTampered(false); setVerification('') }}><RotateCcw size={16} />Reset tamper demo</button><ButtonLink onClick={() => go(threadId ? `reports?thread=${threadId}` : 'reports')}>Report exports</ButtonLink></div>
        {tampered && <div className="notice warning"><AlertTriangle size={17} />The test copy contains a modified record. Verify integrity to check the chain.</div>}
        {error && <p className="form-error" role="alert">{error}</p>}
        {verification && <p className="dim" role="status">{verification === 'Verified' ? 'The records match the baseline SHA-256 chain.' : 'SHA-256 verification failed.'}</p>}
      </div>
      <div className="tabs" role="group" aria-label="Evidence layers">{['Original', caseFile.liveDemo ? 'Summary' : 'AI summary', 'Investigator notes'].map(item => <button key={item} className={layer === item ? 'selected' : ''} aria-pressed={layer === item} onClick={() => setLayer(item)}>{item}</button>)}</div>
      {layer === 'Original' && (chain.length ? <div className="table-wrap"><table><thead><tr><th>Original record</th><th>Timestamp</th><th>SHA-256</th><th>Previous hash</th></tr></thead><tbody>{chain.map((entry, index) => <tr key={entry.id}><td><SourceButton ids={[entry.id]}>{entry.id}</SourceButton></td><td>{formatDate(messages[index].at)} · {formatTime(messages[index].at)}</td><td><code title={entry.hash}>{entry.hash.slice(0, 16)}…</code></td><td><code title={entry.previous}>{entry.previous.slice(0, 16)}…</code></td></tr>)}</tbody></table></div>
        : <Empty title={messages.length && !error ? 'Computing record hashes' : 'No evidence chain available'} />)}
      {layer !== 'Original' && <EvidenceLayer layer={layer} threadId={threadId} />}
    </Panel>
    {!!failures.length && <Panel title="Failures and blocked actions"><div className="panel-body stack">{failures.map((item, index) => <div className="notice warning" key={index}><AlertTriangle size={16} />{item}</div>)}</div></Panel>}
    <ExportHistory />
  </>
}

function EvidenceLayer({ layer, threadId }: { layer: string; threadId?: string }) {
  const { state, caseFile } = useWorkspace()
  const data = reportData(state, caseFile, true, threadId)
  if (layer === 'AI summary' || layer === 'Summary') {
    return data.classification.length ? <div className="panel-body stack">
      {data.classification.map((item, index) => <div className="finding" key={index}><div>
        <strong>{item.account}</strong><p>{item.category} · {item.stage}</p><p>{item.reason}</p>
        <SourceButton ids={item.sources} />
      </div><Badge>{item.verification}</Badge></div>)}
    </div> : <Empty title="No simulated assessments in scope" />
  }
  const notes = data.threads.flatMap(thread => [
    ...thread.annotations.map(text => ({ account: thread.counterpart, text })),
    ...thread.indicators.flatMap(item => item.note ? [{ account: thread.counterpart, text: item.note }] : []),
    ...(thread.followups ?? []).map(text => ({ account: thread.counterpart, text })),
  ])
  const reviews = state.events.filter(event => event.caseId === caseFile.id && event.kind === 'Evidence' && event.sources?.length &&
    (!threadId || event.sources.some(id => data.messages.some(message => message.id === id))))
  return notes.length || reviews.length ? <>
    {!!notes.length && <div className="panel-body stack">{notes.map(({ account, text }, index) => <div className="finding" key={index}><div><strong>{account}</strong><p>{text}</p></div></div>)}</div>}
    {!!reviews.length && <EventList events={reviews} />}
  </> : <Empty title="No investigator notes or clue decisions in scope" />
}

function ExportHistory() {
  const { state, caseFile } = useWorkspace()
  const files = state.exports.filter(item => item.caseId === caseFile.id)
  return <Panel title="Export history" description="SHA-256 is computed from the downloaded file bytes.">
    {files.length ? <div className="table-wrap"><table><thead><tr><th>File</th><th>Export time</th><th>Size</th><th>SHA-256</th></tr></thead><tbody>{files.map(item => <tr key={item.id}><td><span className="inline-meta"><FileText size={16} />{item.name}</span></td><td>{new Date(item.at).toLocaleString()}</td><td>{item.size.toLocaleString()} bytes</td><td><code className="hash-full">{item.hash}</code></td></tr>)}</tbody></table></div> : <Empty title="No files exported for this case" />}
  </Panel>
}

export function Reports({ threadId, guided = false }: { threadId?: string; guided?: boolean }) {
  const { state, caseFile, dispatch, role, go, notify } = useWorkspace()
  const [includePending, setIncludePending] = useState(true)
  const [busy, setBusy] = useState<Format | null>(null)
  const [checking, setChecking] = useState(false)
  const [error, setError] = useState('')
  const sections = consolidate(state, caseFile, includePending, threadId, { showCaseReference: false })
  const accounts = state.threads.filter(item => item.caseId === caseFile.id && (!threadId || item.id === threadId) &&
    !isLocalChannel(item.platform) && item.platform !== 'E-commerce' && item.status !== 'Out of scope')
  async function checkConnections() {
    setError('')
    setChecking(true)
    const results = await Promise.allSettled(accounts.map(item => liveRequest('connection', { caseId: caseFile.id, threadId: item.id })))
    const errors = results.flatMap(result => result.status === 'rejected' ? [String(result.reason)] : [])
    if (errors.length) setError(errors.join(' · '))
    else notify('Account identities verified. See the report for check times and tester confirmations.')
    setChecking(false)
  }
  async function generate(format: Format) {
    setBusy(format); setError('')
    try {
      const { item, blob } = caseFile.liveDemo
        ? await liveExport(caseFile.id, format, includePending, threadId)
        : await generateExport(state, caseFile, format, includePending, threadId)
      download(blob, item.name)
      if (!caseFile.liveDemo) dispatch({ type: 'export', file: item, role })
      notify(`${format} downloaded and hashed`)
    } catch (error) { setError(String(error)) }
    finally { setBusy(null) }
  }
  return <><PageHead title="Reports & exports" description={caseFile.liveDemo ? "The server generates each file from the saved case and records its SHA-256 hash." : "Build an evidence-linked case report and download structured records."} actions={guided && <ButtonLink onClick={() => go('lab')}>Return to guided demo</ButtonLink>} />
    <div className="report-layout">
      <Panel title="Export options"><div className="panel-body stack">
        {caseFile.liveDemo && accounts.length > 0 && <button className="btn" disabled={checking || busy !== null} onClick={checkConnections}>
          {checking ? 'Checking accounts…' : 'Check account connections'}
        </button>}
        {!isInvestigator(role) ? <p className="dim">Only investigators can download case records.</p> : !state.allowDownloads && <p className="dim">An administrator has disabled downloads.</p>}<label className="toggle-label"><input type="checkbox" checked={includePending} onChange={event => setIncludePending(event.target.checked)} />Include unverified findings</label>
        <div className="export-buttons">{(['PDF', 'CSV', 'XLSX'] as const).map(format => <button disabled={checking || busy !== null || !canDownload(state, role)} className={`btn ${format === 'PDF' ? 'primary' : ''}`} key={format} onClick={() => generate(format)}><FileDown size={17} />{busy === format ? `Preparing ${format}…` : `Download ${format}`}</button>)}</div>{error && <p role="alert" className="form-error">{error}</p>}
      </div></Panel>
      <Panel title="Report preview" action={<Badge>{caseFile.liveDemo ? 'TEST ENVIRONMENT' : 'SIMULATED'}</Badge>}><ReportPreview sections={sections} /></Panel>
    </div>
    <ExportHistory />
  </>
}

export function Profiles({ fraud = false }: { fraud?: boolean }) {
  const { state, caseFile, dispatch, role, go, notify } = useWorkspace()
  const threads = state.threads.filter(item => item.caseId === caseFile.id)
  const [selected, setSelected] = useState('')
  const [compareId, setCompareId] = useState('')
  const [annotating, setAnnotating] = useState(false)
  const [note, setNote] = useState('')
  const [busy, setBusy] = useState(false)
  const thread = threads.find(item => item.id === selected) ?? threads[0]
  const compare = threads.find(item => item.id === compareId && item.id !== thread?.id)
  const messages = useMemo(() => evidenceMessages(state.threads.filter(item => item.caseId === caseFile.id)), [state.threads, caseFile.id])
  const [hashes, setHashes] = useState<Record<string, string>>({})
  useEffect(() => {
    let cancelled = false
    setHashes({})
    if (caseFile.liveDemo) {
      setHashes(Object.fromEntries((state.evidenceChain ?? []).map(item => [item.id, item.hash])))
      return
    }
    buildChain(messages).then(chain => {
      if (!cancelled) setHashes(Object.fromEntries(chain.map(item => [item.id, item.hash])))
    }).catch(() => {
      if (!cancelled) setHashes({})
    })
    return () => { cancelled = true }
  }, [messages, state.evidenceChain, caseFile.liveDemo])

  const title = fraud ? 'Fraud analysis' : 'Account profiles'
  const description = fraud ? 'Review suggested patterns and the evidence behind them.' : 'Review source-linked insights for accounts in the selected case.'
  if (!thread) return <><PageHead title={title} description={description} /><Panel><Empty title="No accounts in this case" /></Panel></>
  const profile = accountProfile(state, caseFile, thread)
  const canEditProfile = isInvestigator(role)
  const indicators = thread.indicators.filter(item => item.type !== 'Location')
  const reviewButtons = (item: ProfileFinding) => <ReviewButtons value={item.review} update={review => dispatch({ type: 'profile-review', threadId: thread.id, fieldId: item.id, review, role })} />
  const followups = thread.followups ?? []
  const latest = thread.messages.filter(item => item.author === 'Counterpart' && !item.sealedHash && item.body !== '[Sensitive message withheld]').at(-1)
  async function analyzeLatest() {
    if (!thread || !latest) return
    setBusy(true)
    try {
      const response = await liveRequest('analyze', { caseId: caseFile.id, threadId: thread.id, messageId: latest.id })
      const result = await response.json()
      notify(result.found ? 'AI finding added for review.' : 'Ollama suggested no pattern for this message.')
    } catch (error) {
      notify((error as Error).message)
    } finally {
      setBusy(false)
    }
  }

  async function exportProfile() {
    if (!thread) return
    setBusy(true)
    try {
      const { item, blob } = caseFile.liveDemo
        ? await liveExport(caseFile.id, 'PDF', true, thread.id)
        : await generateExport(state, caseFile, 'PDF', true, thread.id)
      download(blob, item.name)
      if (!caseFile.liveDemo) dispatch({ type: 'export', file: item, role })
      notify('Profile PDF downloaded and hashed')
    } catch (error) {
      notify(error instanceof Error ? error.message : 'Unable to export the profile')
    } finally {
      setBusy(false)
    }
  }

  return <>
    <PageHead title={title} description={description} />
    <div className="report-layout">
      <Panel title="Accounts"><div className="match-list">{threads.map(item => <button key={item.id} className={`match-choice ${item.id === thread.id ? 'current' : ''}`} onClick={() => { setSelected(item.id); setCompareId('') }}><span className="inline-meta"><PlatformIcon platform={item.platform} small /><strong>{item.counterpart}</strong></span><span>{item.platform}</span></button>)}</div></Panel>
      <div className="profile-content">
        <Panel title={fraud ? 'Suggested fraud classification' : thread.counterpart} description={`${thread.platform} · ${thread.account} · ${thread.id}`} action={<Badge>{fraud ? profile.assessment.verification : profile.status}</Badge>}>
          <div className="panel-body stack">
            <div className="notice"><Fingerprint size={17} />This profile contains investigative intelligence. A person’s identity requires independent verification.</div>
            <div><small>Suspected category and stage</small><p>{profile.assessment.category} · {profile.assessment.stage}</p><p>{profile.assessment.reason}</p></div>
            <div className="action-group">
              <SourceButton ids={profile.assessment.sources}>Assessment evidence</SourceButton>
              {caseFile.liveDemo && state.ollamaModel && latest && <button className="btn"
                disabled={busy || thread.modelFindings?.some(item => item.source === latest.id)}
                onClick={analyzeLatest}>Analyze latest message with Ollama</button>}
              <ReviewButtons label="assessment" value={profile.assessment.verification} disabled={!profile.assessment.sources.length} update={review => dispatch({ type: 'fraud', threadId: thread.id, review, role })} />
            </div>
            {!fraud && <div className="action-group">
              <button className="btn" disabled={!canEditProfile} onClick={() => { setNote(''); setAnnotating(true) }}>Add profile annotation</button>
              <button className="btn" disabled={busy || !thread.messages.length || !canDownload(state, role)} onClick={exportProfile}><FileDown size={16} />Export profile PDF</button>
              <button className="btn" onClick={() => go(`reports?thread=${thread.id}`)}>Open profile in report</button>
              <select aria-label="Compare profile" value={compareId} onChange={event => setCompareId(event.target.value)}><option value="">Compare profile</option>{threads.filter(item => item.id !== thread.id).map(item => <option key={item.id} value={item.id}>{item.counterpart}</option>)}</select>
            </div>}
          </div>
        </Panel>
        {compare && <Panel title="Account comparison"><div className="table-wrap"><table><thead><tr><th>Account</th><th>Platform</th><th>Claimed locations</th><th>Evidence</th></tr></thead><tbody>
          {[thread, compare].map(item => <tr key={item.id}><td>{item.counterpart}</td><td>{item.platform}</td><td>{item.indicators.filter(indicator => indicator.type === 'Location').map(indicator => indicator.value).join(', ') || 'No claim recorded'}</td><td><SourceButton ids={item.messages.map(message => message.id)} /></td></tr>)}
        </tbody></table></div></Panel>}
        {!fraud && <><Panel title="Identifiers & claimed locations">
          {thread.indicators.length ? <div className="table-wrap"><table><thead><tr><th>Field</th><th>Value and source</th><th>Class</th><th>Verification</th><th>Review</th></tr></thead><tbody>
            {[...indicators, ...profile.claims].map(item => <tr key={item.id}><td>{item.type === 'Location' ? 'Claimed location' : item.type}</td><td><SourceButton ids={item.sources} title={item.value}>{item.value}</SourceButton>{item.note && <small className="line dim">{item.note}</small>}</td><td><Badge>{item.classification}</Badge></td><td><Badge>{item.review}</Badge></td><td><ReviewButtons value={item.review} update={review => dispatch({ type: 'indicator', threadId: thread.id, indicatorId: item.id, review, role })} /></td></tr>)}
          </tbody></table></div> : <Empty title="No disclosed identifiers" />}
        </Panel>
        <Panel title="Account associations" action={<ButtonLink onClick={() => go('graph')}>Review graph</ButtonLink>}>
          {profile.links.length ? <div className="table-wrap"><table><thead><tr><th>Related account</th><th>Match tier</th><th>Review</th><th>Evidence</th></tr></thead><tbody>
            {profile.links.map(item => <tr key={item.id}><td>{item.counterpart.counterpart}<small className="line dim">{item.counterpart.platform}</small></td><td><Badge>{item.tier}</Badge></td><td><Badge>{item.decision}</Badge></td><td><SourceButton ids={item.sources} title={item.value} /></td></tr>)}
          </tbody></table></div> : <Empty title="No associations recorded" />}
        </Panel></>}
        <Panel title="Significant findings & contradictions">
          {[...profile.findings, ...profile.contradictions].length ? <div className="panel-body stack">
            {[...profile.findings, ...profile.contradictions].map(item => <div className="finding" key={item.id}><div><strong>{item.label}</strong><p>{item.value}</p><SourceButton ids={item.sources} /></div><div className="action-group"><Badge>{item.review}</Badge>{reviewButtons(item)}</div></div>)}
          </div> : <Empty title="No source-linked findings yet" />}
        </Panel>
        {!fraud && <><Panel title="Open questions & follow-up"><div className="panel-body stack">
          {profile.questions.map(item => <div className="finding" key={item.text}><div><p>{item.text}</p><SourceButton ids={item.sources} /></div><button className="btn small-btn" disabled={!canEditProfile || followups.includes(item.text)} onClick={() => dispatch({ type: 'follow-up', threadId: thread.id, question: item.text, role })}>{followups.includes(item.text) ? 'Task added' : 'Add follow-up task'}</button></div>)}
          {followups.map(item => <p key={item} className="dim">Follow-up task: {item}</p>)}
          {!followups.length && !profile.questions.length && <p className="dim">No unresolved questions recorded.</p>}
          {thread.annotations.map((item, index) => <p key={index}>Investigator annotation: {item}</p>)}
        </div></Panel>
        <Panel title="Evidence references" action={<ButtonLink onClick={() => go(`evidence?thread=${thread.id}`)}>Evidence vault</ButtonLink>}>
          {thread.messages.length ? <div className="table-wrap"><table><thead><tr><th>Record</th><th>Author</th><th>Case-chain SHA-256</th></tr></thead><tbody>
            {thread.messages.map(item => <tr key={item.id}><td><SourceButton ids={[item.id]}>{item.id}</SourceButton></td><td>{item.author}</td><td><code className="hash-full">{hashes[item.id] ?? 'Unavailable'}</code></td></tr>)}
          </tbody></table></div> : <Empty title="No original evidence records" />}
        </Panel></>}
      </div>
    </div>
    {annotating && <Modal title="Add profile annotation" close={() => setAnnotating(false)}><form className="stack" onSubmit={event => {
      event.preventDefault()
      dispatch({ type: 'annotate', threadId: thread.id, text: note, role })
      setAnnotating(false)
    }}><label className="field"><span>Investigator annotation</span><textarea rows={4} value={note} onChange={event => setNote(event.target.value)} /></label><button className="btn primary" disabled={!note.trim()}>Save annotation</button></form></Modal>}
  </>
}

function ReviewButtons({ value, update, label, disabled = false }: { value: Verification; update: (review: Verification) => void; label?: string; disabled?: boolean }) {
  const { role } = useWorkspace()
  return <span className="action-group">{(['Accepted', 'Rejected'] as const).map(review =>
    <button className="btn small-btn" key={review} disabled={disabled || !isInvestigator(role) || value === review} onClick={() => update(review)}>{review === 'Accepted' ? 'Accept' : 'Reject'}{label ? ` ${label}` : ''}</button>
  )}</span>
}
