import { Activity, ArrowDownRight, ArrowRight, ArrowUpRight, CalendarDays, Crosshair, Fingerprint, FolderOpen, GitFork, MessageSquare, Plus, ShieldCheck } from 'lucide-react'
import { isInvestigator } from './store'
import ClueQueue from './ClueQueue'
import { Badge, ButtonLink, Empty, EventList, PageHead, Panel, PlatformIcon, useWorkspace } from './ui'
import { caseAssociations, formatDate, platforms } from './model'

export default function Dashboard() {
  const { state, caseFile, go, role } = useWorkspace()
  const threads = state.threads.filter(thread => thread.caseId === caseFile.id)
  const active = threads.filter(thread => thread.status === 'Active').length
  const paused = threads.filter(thread => thread.status === 'Paused').length
  const pending = caseFile.approval === 'Awaiting approval'
  const matches = caseAssociations(state, caseFile.id).filter(item => item.decision === 'Pending')
  const indicators = threads.flatMap(thread => thread.indicators)
  const events = state.events.filter(event => !event.caseId || event.caseId === caseFile.id)
  const stats = [
    { label: 'Case conversations', value: threads.length, icon: FolderOpen, color: 'sky', detail: caseFile.approval, route: 'cases' },
    { label: 'Active conversations', value: active, icon: MessageSquare, color: 'green', detail: `${paused} paused`, route: 'inbox?status=Active' },
    { label: 'Extracted indicators', value: indicators.length, icon: Fingerprint, color: 'violet', detail: `${indicators.filter(item => item.review === 'Pending').length} pending verification`, route: 'indicators' },
    { label: 'Suggested associations', value: matches.length, icon: GitFork, color: 'amber', detail: `${matches.filter(item => item.tier === 'Exact').length} exact matches`, route: 'graph' },
  ]
  const alerts = [
    ...(pending ? [{ icon: ShieldCheck, color: 'amber', name: 'Engagement approval needed', description: caseFile.category, badge: 'Approval', action: () => go(`approval/${caseFile.id}`) }] : []),
    ...(matches.length ? [{ icon: GitFork, color: 'violet', name: 'New cross-platform association', description: matches[0].label, badge: matches[0].tier, action: () => go('graph') }] : []),
  ]

  return <>
    <PageHead title="Command Center" description="Monitor the active case, review investigative leads, and manage AI engagements." actions={<><span className="date-chip"><CalendarDays size={16} />{formatDate(new Date().toISOString())}</span>{isInvestigator(role) && <a className="btn" href="?live"><Activity size={16} />Live demo</a>}<button className="btn primary" disabled={!isInvestigator(role)} onClick={() => go('cases/new')}><Plus size={17} /> New case</button></>} />
    <div className="stats-grid">
      {stats.map(({ label, value, icon: Icon, color, detail, route }) => <button className="stat panel" key={label} onClick={() => go(route)}>
        <div className="stat-top"><span className={`feature-icon ${color}`}><Icon size={19} /></span><ArrowUpRight size={17} className="stat-arrow" /></div>
        <div className="stat-value">{String(value).padStart(2, '0')}</div>
        <div className="stat-label">{label}</div><div className="stat-foot"><i className={color} />{detail}</div>
      </button>)}
    </div>
    <ClueQueue key={caseFile.id} />
    <div className="dashboard-row">
      <Panel title="Attention queue" description="Items that need investigator review" action={<ButtonLink onClick={() => go('approvals')}>View queue</ButtonLink>}>
        {alerts.length ? <div className="attention-list">{alerts.map(({ icon: Icon, color, name, description, badge, action }) => <button className="attention-item" key={name} onClick={action}>
          <span className={`feature-icon ${color}`}><Icon size={17} /></span><span className="attention-copy"><strong>{name}</strong><small>{description}</small></span>
          <Badge>{badge}</Badge><ArrowRight size={15} className="row-arrow" />
        </button>)}</div> : <Empty title="No items need review" />}
      </Panel>
      <Panel title="Activity feed" description="Recent events for the active case" action={<ButtonLink onClick={() => go('audit')}>Audit log</ButtonLink>}>
        <EventList events={events.slice(0, 4)} compact />
      </Panel>
    </div>
    <Panel title="Platform integrations" description="Connector availability and permission status" action={<ButtonLink onClick={() => go('integrations')}>View integrations</ButtonLink>}>
      <div className="platform-strip">{(Object.keys(platforms) as (keyof typeof platforms)[]).map(platform => <button className="platform-tile" key={platform} onClick={() => go(`integrations/${encodeURIComponent(platform)}`)}>
        <div><PlatformIcon platform={platform} /><ArrowUpRight size={14} className="row-arrow" /></div><strong>{platform}</strong>
        <span className="platform-status"><Badge dot>{platforms[platform].state}</Badge><Badge>SIMULATED</Badge></span>
      </button>)}</div>
    </Panel>
    <Panel title="Investigation signals" action={<Activity size={17} className="dim" />}>
      {indicators.length ? <div className="signals">
        <div><span className="feature-icon sky"><Fingerprint size={16} /></span><p><strong>{indicators.filter(item => item.classification === 'Observed identifier').length}</strong> observed identifiers</p><Crosshair size={15} className="dim" /></div>
        <div><span className="feature-icon amber"><ArrowDownRight size={16} /></span><p><strong>{indicators.filter(item => item.classification === 'Unverified claim').length}</strong> unverified claims</p><ArrowUpRight size={15} className="dim" /></div>
      </div> : <Empty />}
    </Panel>
  </>
}
