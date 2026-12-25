import { useState } from 'react'
import { caseClues } from './clues'
import type { ClueReview } from './model'
import { isInvestigator } from './store'
import { Badge, ButtonLink, Empty, Modal, Panel, SourceButton, useWorkspace } from './ui'

export function ClueCard({ review }: { review: ClueReview }) {
  const { dispatch, role } = useWorkspace()
  const [decision, setDecision] = useState<'Dismissed' | 'Completed' | null>(null)
  const [note, setNote] = useState('')
  const { clue, status, includeInReport } = review
  const canDecide = isInvestigator(role)
  const update = (next: ClueReview['status'], reason?: string) => dispatch({
    type: 'clue-review', caseId: clue.caseId, clueId: clue.id, status: next, note: reason, role,
  })

  function reviewWithNote(next: 'Dismissed' | 'Completed') {
    setNote('')
    setDecision(next)
  }

  return <article className="clue-card stack">
    <div className="clue-heading"><h3>{clue.title}</h3><Badge>{status}</Badge></div>
    <p>{clue.finding}</p>
    <p className="dim">{clue.reason}</p>
    <p><strong>Next check</strong> {clue.nextStep}</p>
    {review.note && <p className="dim"><strong>Investigator note</strong> {review.note}</p>}
    <div className="action-group">
      <SourceButton ids={clue.sources}>Review original messages</SourceButton>
      {status === 'Needs review' && <button className="btn primary" disabled={!canDecide} onClick={() => update('Follow-up')}>Create follow-up</button>}
      {status === 'Follow-up' && <button className="btn" disabled={!canDecide} onClick={() => reviewWithNote('Completed')}>Complete follow-up</button>}
      {(status === 'Needs review' || status === 'Follow-up') && <button className="btn" disabled={!canDecide} onClick={() => reviewWithNote('Dismissed')}>Dismiss clue</button>}
      {(status === 'Completed' || status === 'Dismissed') && <button className="btn" disabled={!canDecide} onClick={() => update('Needs review')}>Reopen clue</button>}
      {status !== 'Dismissed' && <label className="toggle-label"><input type="checkbox" checked={includeInReport} disabled={!canDecide} onChange={event => dispatch({ type: 'clue-report', caseId: clue.caseId, clueId: clue.id, include: event.target.checked, role })} />Include in report</label>}
    </div>
    {decision && <Modal title={decision === 'Dismissed' ? 'Dismiss clue' : 'Complete follow-up'} close={() => setDecision(null)}>
      <form className="stack" onSubmit={event => { event.preventDefault(); if (note.trim()) { update(decision, note); setDecision(null) } }}>
        <label className="field"><span>{decision === 'Dismissed' ? 'Reason for dismissal' : 'Review outcome'}</span><textarea rows={3} required value={note} onChange={event => setNote(event.target.value)} /></label>
        <button className="btn primary" disabled={!note.trim() || !canDecide}>Save decision</button>
      </form>
    </Modal>}
  </article>
}

export default function ClueQueue() {
  const { state, caseFile, go } = useWorkspace()
  const [showReviewed, setShowReviewed] = useState(false)
  const reviews = caseClues(state, caseFile.id)
  const open = reviews.filter(item => item.status === 'Needs review' || item.status === 'Follow-up')
  const visible = showReviewed ? reviews.filter(item => item.status === 'Completed' || item.status === 'Dismissed') : open

  return <Panel title="Investigator clue queue" description="Source-linked leads and follow-ups for the active case" action={<ButtonLink onClick={() => go('reports')}>Open report</ButtonLink>}>
    <div className="tabs" role="group" aria-label="Clue queue view">
      <button className={!showReviewed ? 'selected' : ''} aria-pressed={!showReviewed} onClick={() => setShowReviewed(false)}>Open clues ({open.length})</button>
      <button className={showReviewed ? 'selected' : ''} aria-pressed={showReviewed} onClick={() => setShowReviewed(true)}>Reviewed ({reviews.length - open.length})</button>
    </div>
    {visible.length ? <div className="panel-body clue-grid">{visible.map(review => <ClueCard key={review.clue.id} review={review} />)}</div>
      : <Empty title={showReviewed ? 'No reviewed clues' : 'No open clues'} />}
  </Panel>
}
