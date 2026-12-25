import { useEffect, useMemo, useState } from 'react'
import { ChevronRight, X } from 'lucide-react'
import { buildChain, evidenceMessages } from './evidence'
import { formatDate, formatTime } from './model'
import { Badge, Empty, PlatformIcon, useWorkspace } from './ui'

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
        const start = title ? message.body.toLowerCase().indexOf(title.toLowerCase()) : -1
        const end = start + (title?.length ?? 0)
        const hash = result?.messages === messages ? result.hashes?.get(id) ?? 'Unavailable' : 'Computing…'
        return <article className="source-record" key={id}>
          <div className="inline-meta"><PlatformIcon platform={thread.platform} small /><strong>{thread.platform}</strong><Badge>{caseFile.liveDemo ? 'SYNTHETIC' : 'SIMULATED'}</Badge></div>
          <p className="dim">{thread.counterpart} · {message.author}</p>
          <blockquote>{start < 0 ? message.body : <>{message.body.slice(0, start)}<mark>{message.body.slice(start, end)}</mark>{message.body.slice(end)}</>}</blockquote>
          <small>{message.id} · {formatDate(message.at)} · {formatTime(message.at)} · {message.delivery}</small>
          <small>Case-chain SHA-256 <code className="hash-full">{hash}</code></small>
          <button className="text-btn" onClick={() => go(`conversation/${thread.id}`)}>Open conversation<ChevronRight size={15} /></button>
        </article>
      })}</div>
    </aside>
  </div>
}
