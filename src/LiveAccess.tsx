import { useState } from 'react'
import type { AppState } from './model'
import { liveRequest } from './liveApi'
import { Badge, EventList, PageHead, Panel } from './ui'

export function SignIn({ setup, onSuccess }: { setup: boolean; onSuccess: () => void }) {
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)
  async function submit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const data = Object.fromEntries(new FormData(event.currentTarget))
    setBusy(true)
    setError('')
    try {
      await liveRequest(setup ? 'setup' : 'login', data)
      onSuccess()
    } catch (error) {
      setError(error instanceof Error ? error.message : String(error))
    } finally { setBusy(false) }
  }
  return <main className="main-content live-login">
    <PageHead title="CASE TRACE" description="Authorized test environment · Fictional records only" />
    <Panel title={setup ? 'Set up demo accounts' : 'Sign in'}>
      <form className="panel-body stack" onSubmit={submit}>
        {setup ? <>
          <p>Choose two different passwords with at least 10 characters each. You’ll start as Investigator.</p>
          <label className="field">Investigator password
            <input type="password" name="investigator" required minLength={10} maxLength={128} autoComplete="new-password" />
          </label>
          <label className="field">Administrator password
            <input type="password" name="administrator" required minLength={10} maxLength={128} autoComplete="new-password" />
          </label>
        </> : <>
          <label className="field">Role
            <select name="role" autoComplete="username"><option>Investigator</option><option>Administrator</option></select>
          </label>
          <label className="field">Password
            <input name="password" type="password" autoComplete="current-password" required maxLength={128} />
          </label>
        </>}
        {error && <p className="form-error" role="alert">{error}</p>}
        <button className="btn primary" disabled={busy}>{setup ? 'Create accounts' : 'Sign in'}</button>
        <a href="./" className="btn">Return to simulations</a>
      </form>
    </Panel>
  </main>
}

export interface Permissions {
  caseId: string
  ref: string
  caseAccess: boolean
  allowDownloads: boolean
  events: AppState['events']
}

export function Administration({ permissions }: { permissions: Permissions }) {
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)
  async function update(type: 'set-case-access' | 'set-downloads', allowed: boolean) {
    setBusy(true)
    setError('')
    try {
      await liveRequest('actions', { caseId: permissions.caseId, action: { type, allowed } })
    } catch (error) { setError(error instanceof Error ? error.message : String(error)) }
    finally { setBusy(false) }
  }
  return <>
    <PageHead title="Administrator" description="Manage the investigator’s access to the current demo case." />
    <div className="dashboard-row">
      <Panel title="Permissions" action={<Badge>{permissions.caseAccess ? 'Active' : 'Restricted'}</Badge>}>
        <div className="panel-body stack">
          <label className="toggle-label"><input type="checkbox" checked={permissions.caseAccess} disabled={busy}
            onChange={event => update('set-case-access', event.target.checked)} />Allow investigator case access</label>
          <p className="dim">Revoking access clears the case from open investigator and Test Sender windows.</p>
          <label className="toggle-label"><input type="checkbox" checked={permissions.allowDownloads} disabled={busy}
            onChange={event => update('set-downloads', event.target.checked)} />Allow investigator downloads</label>
          <p className="dim">Controls all case reports and evidence packages. The setting carries over to the next demo case.</p>
          {error && <p className="form-error" role="alert">{error}</p>}
        </div>
      </Panel>
      <Panel title="Permission history"><EventList events={permissions.events} /></Panel>
    </div>
  </>
}
