import { createContext, useContext, useEffect, useRef } from 'react'
import type { Dispatch, ReactNode } from 'react'
import { ArrowUpRight, Check, ChevronRight, CircleAlert, FileSearch, Fingerprint, Globe2, Instagram, Link2, MessageCircle, MessageSquare, Send, X } from 'lucide-react'
import type { AppState, CaseFile, Platform, Role } from './model'
import { formatTime, isLocalChannel, platforms, simulatedMessenger } from './model'
import type { Action } from './store'

export interface Services {
  state: AppState
  dispatch: Dispatch<Action>
  role: Role
  caseFile: CaseFile
  setCase: (id: string) => void
  go: (page: string) => void
  source: (ids: string[], title?: string) => void
  notify: (message: string) => void
}

export const Workspace = createContext<Services | null>(null)
export function useWorkspace() {
  const context = useContext(Workspace)
  if (!context) throw new Error('Workspace context unavailable')
  return context
}

const platformIcons = { Telegram: Send, WhatsApp: MessageCircle, Instagram, Messenger: MessageSquare, X, 'E-commerce': Globe2 }

export function PlatformIcon({ platform, small = false }: { platform: Platform; small?: boolean }) {
  const Icon = isLocalChannel(platform) ? MessageSquare : platformIcons[platform]
  const color = isLocalChannel(platform) ? (platform === simulatedMessenger ? 'blue' : 'sky') : platforms[platform].color
  return <span title={platform} className={`platform-icon ${color} ${small ? 'small' : ''}`}><Icon size={small ? 15 : 19} /></span>
}

const badgeColors: Record<string, string> = {
  Active: 'green', Connected: 'green', Accepted: 'green', Approved: 'green', Verified: 'green',
  High: 'amber', Paused: 'amber', Restricted: 'amber', Pending: 'amber', 'Needs evidence': 'amber', 'Unverified claim': 'amber', 'Needs review': 'amber',
  Medium: 'sky', 'Awaiting approval': 'sky', 'Pending approval': 'sky', Exact: 'sky', Manual: 'sky', 'Observed identifier': 'sky', 'Follow-up': 'sky',
  Error: 'red', Failed: 'red', Rejected: 'red', 'Tamper detected': 'red',
  SIMULATED: 'violet', 'AI inference': 'violet', Probable: 'violet',
}

export function Badge({ children, dot = false }: { children: string; dot?: boolean }) {
  return <span className={`badge ${badgeColors[children] ?? 'muted'}`}>{dot && <i />}{children}</span>
}

export function PageHead({ title, description, actions, parent }: { title: string; description?: string; actions?: ReactNode; parent?: { title: string; click: () => void } }) {
  return <header className="page-head">
    <div>{parent && <div className="crumb"><button onClick={parent.click}>{parent.title}</button><ChevronRight size={13} /><span>{title}</span></div>}
      <h1>{title}</h1>{description && <p>{description}</p>}</div>
    {actions && <div className="action-group">{actions}</div>}
  </header>
}

export function Panel({ title, description, action, children, className = '' }: { title?: string; description?: string; action?: ReactNode; children: ReactNode; className?: string }) {
  return <section className={`panel ${className}`}>
    {(title || action) && <div className="panel-head"><div>{title && <h2>{title}</h2>}{description && <p>{description}</p>}</div>{action}</div>}
    {children}
  </section>
}

export function ButtonLink({ children, onClick }: { children: ReactNode; onClick: () => void }) {
  return <button className="text-btn" onClick={onClick}>{children}<ArrowUpRight size={14} /></button>
}

export function Empty({ title = 'No records', description }: { title?: string; description?: string }) {
  return <div className="empty"><FileSearch size={26} /><strong>{title}</strong>{description && <p>{description}</p>}</div>
}

export function SourceButton({ ids, title, children }: { ids: string[]; title?: string; children?: ReactNode }) {
  const { source } = useWorkspace()
  return <button className="text-btn" disabled={!ids.length} onClick={() => source(ids, title)}><Link2 size={14} />{children ?? 'View source'}</button>
}

export function EventList({ events, compact = false }: { events: AppState['events']; compact?: boolean }) {
  const workspace = useContext(Workspace)
  if (!events.length) return <Empty title="No activity recorded" />
  return <div className={`event-list ${compact ? 'compact' : ''}`}>
    {events.map(event => {
      const Icon = event.kind === 'Alert' ? CircleAlert : event.kind === 'Evidence' ? Fingerprint : event.kind === 'Approval' ? Check : event.kind === 'Agent' ? Link2 : MessageSquare
      return <div className="event-row" key={event.id}>
        <span className={`event-icon ${event.kind.toLowerCase()}`}><Icon size={16} /></span>
        <div className="event-text">
          {workspace && event.threadId ? <button onClick={() => workspace.go(`conversation/${event.threadId}`)}>{event.label}</button> : <strong>{event.label}</strong>}
          <p>{event.detail}{!compact && ` · ${event.actor}`}</p>
          {workspace && !compact && !!event.sources?.length && <SourceButton ids={event.sources} />}
        </div>
        <time dateTime={event.at}>{formatTime(event.at)}</time>
      </div>
    })}
  </div>
}

export function Modal({ title, children, close }: { title: string; children: ReactNode; close: () => void }) {
  const dialog = useRef<HTMLElement>(null)
  useEffect(() => {
    const previous = document.activeElement as HTMLElement | null
    const element = dialog.current
    if (element && !element.contains(previous)) element.focus()
    return () => { if (element && !element.contains(previous)) previous?.focus() }
  }, [])

  return <div className="scrim" onClick={close}><section ref={dialog} tabIndex={-1} role="dialog" aria-modal="true" aria-label={title} className="modal" onClick={event => event.stopPropagation()} onKeyDown={event => {
    if (event.key === 'Escape') { event.stopPropagation(); close() }
    if (event.key !== 'Tab') return
    const elements = [...event.currentTarget.querySelectorAll<HTMLElement>('button:not(:disabled), input:not(:disabled), select:not(:disabled), textarea:not(:disabled), a[href]')]
    const first = elements[0]
    const last = elements.at(-1)
    if (!first || !last) { event.preventDefault(); return }
    if (event.shiftKey && (document.activeElement === first || document.activeElement === event.currentTarget)) {
      event.preventDefault(); last.focus()
    } else if (!event.shiftKey && document.activeElement === last) {
      event.preventDefault(); first.focus()
    }
  }}><div className="panel-head"><h2>{title}</h2><button className="icon-btn" aria-label="Close dialog" onClick={close}><X size={20} /></button></div><div className="modal-content">{children}</div></section></div>
}
