import { Activity, ArrowDownRight, ArrowRight, ArrowUpRight, CalendarDays, CircleAlert, Crosshair, Fingerprint, FolderOpen, GitFork, MessageSquare, Plus, ShieldCheck } from 'lucide-react'
import { Badge, ButtonLink, Empty, EventList, PageHead, Panel, PlatformIcon, useWorkspace } from './ui'
import { formatDate, platforms } from './model'
import type { Platform } from './model'

export default function Dashboard() {
  const { state, go, setCase } = useWorkspace()
  const active = state.threads.filter(thread => thread.status === 'Active').length
  const paused = state.threads.filter(thread => thread.status === 'Paused').length
  const pending = state.cases.filter(item => item.approval === 'Awaiting approval')
  const matches = state.associations.filter(item => item.decision === 'Pending')
  const indicators = state.threads.flatMap(thread => thread.indicators)
  const stats = [
    { label: 'Open cases', value: state.cases.filter(item => state.threads.some(thread => thread.caseId === item.id && !['Completed', 'Failed'].includes(thread.status))).length, icon: FolderOpen, color: 'sky', detail: `${pending.length} awaiting approval`, route: 'cases' },
    { label: 'Active conversations', value: active, icon: MessageSquare, color: 'green', detail: `${paused} paused`, route: 'inbox?status=Active' },
    { label: 'Extracted indicators', value: indicators.length, icon: Fingerprint, color: 'violet', detail: `${indicators.filter(item => item.review === 'Pending').length} pending verification`, route: 'indicators' },
    { label: 'Suggested associations', value: matches.length, icon: GitFork, color: 'amber', detail: `${matches.filter(item => item.tier === 'Exact').length} exact matches`, route: 'graph' },
  ]
  const alerts = [
    ...pending.map(item => ({ icon: ShieldCheck, color: 'amber', name: 'Engagement approval needed', description: `${item.ref} · ${item.category}`, badge: 'Approval', action: () => { setCase(item.id); go(`approval/${item.id}`) } })),
    ...(matches.length ? [{ icon: GitFork, color: 'violet', name: 'New cross-platform association', description: `${matches[0].label} · ${state.cases.find(item => item.id === matches[0].caseId)?.ref ?? ''}`, badge: matches[0].tier, action: () => { setCase(matches[0].caseId); go('graph') } }] : []),
    { icon: CircleAlert, color: 'red', name: 'X connector needs attention', description: 'Direct messaging permission unavailable', badge: 'Error', action: () => go('integrations/X') },
  ]

  return <>
    <PageHead title="Command Center" description="Monitor cases, review investigative leads, and manage AI engagements." actions={<><span className="date-chip"><CalendarDays size={16} />{formatDate(new Date().toISOString())}</span><button className="btn primary" onClick={() => go('cases/new')}><Plus size={17} /> New case</button></>} />
    <div className="stats-grid">
      {stats.map(({ label, value, icon: Icon, color, detail, route }) => <button className="stat panel" key={label} onClick={() => go(route)}>
        <div className="stat-top"><span className={`feature-icon ${color}`}><Icon size={19} /></span><ArrowUpRight size={17} className="stat-arrow" /></div>
        <div className="stat-value">{String(value).padStart(2, '0')}</div>
        <div className="stat-label">{label}</div><div className="stat-foot"><i className={color} />{detail}</div>
      </button>)}
    </div>
    <div className="dashboard-row">
      <Panel title="Attention queue" description="Items that need investigator review" action={<ButtonLink onClick={() => go('approvals')}>View queue</ButtonLink>}>
        <div className="attention-list">{alerts.map(({ icon: Icon, color, name, description, badge, action }) => <button className="attention-item" key={name} onClick={action}>
          <span className={`feature-icon ${color}`}><Icon size={17} /></span><span className="attention-copy"><strong>{name}</strong><small>{description}</small></span>
          <Badge>{badge}</Badge><ArrowRight size={15} className="row-arrow" />
        </button>)}</div>
      </Panel>
      <Panel title="Activity feed" description="Recent events across the workspace" action={<ButtonLink onClick={() => go('audit')}>Audit log</ButtonLink>}>
        <EventList events={state.events.slice(0, 4)} compact />
      </Panel>
    </div>
    <Panel title="Platform integrations" description="Connector availability and permission status" action={<ButtonLink onClick={() => go('integrations')}>Manage integrations</ButtonLink>}>
      <div className="platform-strip">{(Object.keys(platforms) as Platform[]).map(platform => <button className="platform-tile" key={platform} onClick={() => go(`integrations/${encodeURIComponent(platform)}`)}>
        <div><PlatformIcon platform={platform} /><ArrowUpRight size={14} className="row-arrow" /></div><strong>{platform}</strong>
        <span className="platform-status"><Badge dot>{platforms[platform].state}</Badge><Badge>SIMULATED</Badge></span>
      </button>)}</div>
    </Panel>
    <div className="dashboard-row second-row">
      <Panel title="Recent cases" action={<ButtonLink onClick={() => go('cases')}>All cases</ButtonLink>}>
        <div className="table-wrap"><table><thead><tr><th>Case reference</th><th>Category</th><th>Priority</th></tr></thead><tbody>{[...state.cases].sort((a, b) => b.date.localeCompare(a.date)).slice(0, 3).map(item =>
          <tr key={item.id}><td><button className="text-btn" onClick={() => { setCase(item.id); go(`case/${item.id}`) }}>{item.ref}</button></td><td>{item.category}</td><td><Badge>{item.priority}</Badge></td></tr>)}</tbody></table></div>
      </Panel>
      <Panel title="Investigation signals" action={<Activity size={17} className="dim" />}>
        {indicators.length ? <div className="signals">
          <div><span className="feature-icon sky"><Fingerprint size={16} /></span><p><strong>{indicators.filter(item => item.classification === 'Observed identifier').length}</strong> observed identifiers</p><Crosshair size={15} className="dim" /></div>
          <div><span className="feature-icon amber"><ArrowDownRight size={16} /></span><p><strong>{indicators.filter(item => item.classification === 'Unverified claim').length}</strong> unverified claims</p><ArrowUpRight size={15} className="dim" /></div>
        </div> : <Empty />}
      </Panel>
    </div>
  </>
}
