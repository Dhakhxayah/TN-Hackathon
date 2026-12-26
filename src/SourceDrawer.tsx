import { useEffect, useMemo, useState } from 'react'
import { ChevronRight, X } from 'lucide-react'
import { buildChain, evidenceMessages } from './evidence'
import { formatDate, formatTime, simulatedMessenger, testChannel } from './model'
import { Badge, Empty, PlatformIcon, useWorkspace } from './ui'
import { liveRequest } from './liveApi'

function ReceiptConfirmation({ threadId, messageId }: { threadId: string; messageId: string }) {
  const { caseFile, state } = useWorkspace()
  const [error, setError] = useState('')
  const confirmed = state.events.find(item => item.label === 'Tester receipt confirmed' && item.sources?.includes(messageId))
  if (confirmed) return <small>Tester receipt confirmed · {confirmed.detail}</small>
  return <details>
    <summary>Record tester confirmation</summary>
    <form className="stack" onSubmit={async event => {
      event.preventDefault()
      const reference = new FormData(event.currentTarget).get('reference')
      try {
        await liveRequest('confirm-receipt', { caseId: caseFile.id, threadId, messageId, reference })
      } catch (error) {
        setError(String(error))
      }
    }}>
      <label className="field">Tester confirmation or screenshot reference<input name="reference" required maxLength={300} /></label>
      {error && <p role="alert">{error}</p>}
      <button className="btn">Confirm receipt on platform</button>
    </form>
  </details>
}

function SealedRecord({ messageId }: { messageId: string }) {
  const { caseFile } = useWorkspace()
  const [body, setBody] = useState('')
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)
  useEffect(() => {
    if (!body) return
    const timer = window.setTimeout(() => setBody(''), 30000)
    return () => window.clearTimeout(timer)
  }, [body])
  if (body) return <><blockquote>{body}</blockquote><button className="btn" onClick={() => setBody('')}>Hide original</button></>
  return <details>
    <summary>Review sealed original</summary>
    <form className="stack" onSubmit={async event => {
      event.preventDefault()
      const form = event.currentTarget
      const data = Object.fromEntries(new FormData(form))
      form.reset()
      setBusy(true)
      setError('')
      try {
        const response = await liveRequest('original', { caseId: caseFile.id, messageId, ...data })
        setBody((await response.json()).body)
      } catch (error) {
        setError(String(error))
      } finally {
        setBusy(false)
      }
    }}>
      <p>Review is logged. The original is retained for 30 days and hidden again after 30 seconds.</p>
      <label className="field">Review reason<input required maxLength={300} name="reason" /></label>
      <label className="field">Investigator password<input required type="password" name="password" autoComplete="current-password" /></label>
      {error && <p role="alert">{error}</p>}
      <button className="btn" disabled={busy}>Reveal original</button>
    </form>
  </details>
}

export default function SourceDrawer({ ids, title, close }: { ids: string[]; title?: string; close: () => void }) {
  const { state, caseFile, go } = useWorkspace()
  const threads = useMemo(() => state.threads.filter(thread => thread.caseId === caseFile.id), [state.threads, caseFile.id])
  const messages = useMemo(() => evidenceMessages(threads), [threads])
  const [result, setResult] = useState<{ messages: typeof messages; hashes: Map<string, string> | null }>()

  useEffect(() => {
    if (caseFile.liveDemo) {
      setResult({ messages, hashes: new Map(state.evidenceChain?.map(item => [item.id, item.hash])) })
      return
    }
    let cancelled = false
    buildChain(messages).then(chain => {
      if (!cancelled) setResult({ messages, hashes: new Map(chain.map(item => [item.id, item.hash])) })
    }).catch(() => {
      if (!cancelled) setResult({ messages, hashes: null })
    })
    return () => { cancelled = true }
  }, [messages, caseFile.liveDemo, state.evidenceChain])

  return <div className="drawer-scrim" onClick={close}>
    <aside className="source-drawer" role="dialog" aria-modal="true" aria-label="Source evidence" onClick={event => event.stopPropagation()}>
      <div className="panel-head"><div><h2>Source evidence</h2><p>Original records</p></div><button className="icon-btn" aria-label="Close evidence drawer" autoFocus onClick={close}><X size={21} /></button></div>
      <div className="drawer-content stack">{title && <h3>{title}</h3>}{[...new Set(ids)].map(id => {
        const message = messages.find(item => item.id === id)
        const thread = message && threads.find(item => item.id === message.threadId)
        if (!message || !thread) return <Empty key={id} title="Source unavailable" description={id} />
        const raw = thread.indicators.find(item => item.sources.includes(id) && item.value === title)?.raw ?? title
        const start = raw ? message.body.toLowerCase().indexOf(raw.toLowerCase()) : -1
        const end = start + (raw?.length ?? 0)
        const hash = result?.messages === messages ? result.hashes?.get(id) ?? 'Unavailable' : 'Computing…'
        return <article className="source-record" key={id}>
          <div className="inline-meta"><PlatformIcon platform={thread.platform} small /><strong>{thread.platform}</strong><Badge>{!caseFile.liveDemo || thread.platform === simulatedMessenger ? 'SIMULATED' : thread.platform === testChannel ? 'SYNTHETIC' : 'TEST ACCOUNT'}</Badge></div>
          <p className="dim">{thread.counterpart} · {message.author}</p>
          <blockquote>{start < 0 ? message.body : <>{message.body.slice(0, start)}<mark>{message.body.slice(start, end)}</mark>{message.body.slice(end)}</>}</blockquote>
          <small>{message.id} · {formatDate(message.at)} · {formatTime(message.at)} · {message.delivery}{state.deliveryUpdates?.[id] && " → " + state.deliveryUpdates[id].status}</small>
          {message.sealedHash && <SealedRecord messageId={message.id} />}
          {message.interaction && <small>{message.interaction}</small>}
          {message.platformId && <small>Platform record {message.platformId}{message.platformTime && ' · ' + message.platformTime}</small>}
          {caseFile.liveDemo && message.platformId && message.author === 'Ollama' && message.delivery === 'Sent' &&
            <ReceiptConfirmation threadId={thread.id} messageId={message.id} />}
          {message.attachmentIds?.length && <small>Attachments {message.attachmentIds.join(', ')}</small>}
          {message.page && <small>{message.page}</small>}
          <small>Case-chain SHA-256 <code className="hash-full">{hash}</code></small>
          <button className="text-btn" onClick={() => go(`conversation/${thread.id}`)}>Open conversation<ChevronRight size={15} /></button>
        </article>
      })}</div>
    </aside>
  </div>
}
