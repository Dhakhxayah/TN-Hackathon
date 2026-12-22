import { caseAssociations } from './model'
import type { AppState, Association, CaseClue, ClueReview } from './model'
import { accountProfile } from './profile'

export function associationClue(match: Association): CaseClue {
  return {
    id: `${match.caseId}/association/${match.id}`,
    caseId: match.caseId,
    threadIds: match.threadIds,
    sources: match.sources,
    title: 'Association needs corroboration',
    finding: `${match.label} · ${match.value}`,
    reason: 'The source records show a possible link between accounts.',
    nextStep: 'Find an independent record that supports or rules out the suggested association.',
  }
}

export function caseClues(state: AppState, caseId: string): ClueReview[] {
  const caseFile = state.cases.find(item => item.id === caseId)
  if (!caseFile) return []
  const threads = state.threads.filter(thread => thread.caseId === caseId)
  const messages = new Map(threads.flatMap(thread => thread.messages.map(message => [message.id, message] as const)))
  const clues = new Map<string, ClueReview>()
  for (const review of Object.values(state.clueReviews ?? {})) {
    if (review.clue.caseId === caseId) clues.set(review.clue.id, review)
  }

  function suggest(clue: CaseClue, followUp = false) {
    if (clues.has(clue.id) || !clue.sources.length || !clue.sources.every(id => messages.has(id))) return
    clues.set(clue.id, { clue, status: followUp ? 'Follow-up' : 'Needs review', includeInReport: followUp })
  }

  for (const thread of threads) {
    const profile = accountProfile(state, caseFile, thread)
    for (const finding of profile.contradictions.filter(item => item.review !== 'Rejected')) {
      const threadIds = [...new Set(finding.sources.map(id => messages.get(id)?.threadId ?? thread.id))]
      suggest({
        id: `${caseId}/location/${[...finding.claimIds].sort().join('/')}`,
        caseId, threadIds, sources: finding.sources, title: finding.label, finding: finding.value,
        reason: 'The linked accounts make different claims. The shared indicator alone cannot establish identity or location.',
        nextStep: 'Find an independent source to corroborate the claimed locations.',
      })
    }
    const networkSources = new Set(thread.indicators.filter(item => item.type === 'Network' && item.review !== 'Rejected').flatMap(item => item.sources))
    for (const wallet of thread.indicators.filter(item => item.type === 'Wallet' && item.review !== 'Rejected')) {
      if (wallet.sources.some(id => networkSources.has(id))) continue
      suggest({
        id: `${caseId}/wallet/${thread.id}/${wallet.id}`,
        caseId, threadIds: [thread.id], sources: wallet.sources,
        title: 'Wallet network needs corroboration',
        finding: `A message disclosed the wallet reference ${wallet.value}.`,
        reason: 'The source records for this wallet reference have no network recorded in their indicators.',
        nextStep: 'Identify an original record that documents the wallet network.',
      })
    }
  }
  for (const match of caseAssociations(state, caseId)) {
    if (match.decision === 'Needs evidence') suggest(associationClue(match), true)
  }
  const latestSource = (review: ClueReview) => Math.max(0, ...review.clue.sources.map(id => Date.parse(messages.get(id)?.at ?? '') || 0))
  return [...clues.values()].sort((a, b) => latestSource(b) - latestSource(a))
}

export function reportClues(state: AppState, caseId: string, threadId?: string) {
  return caseClues(state, caseId).filter(({ clue, includeInReport }) => includeInReport && (!threadId || clue.threadIds.includes(threadId)))
}
