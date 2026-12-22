import { caseAssociations } from './model'
import type { AppState, CaseFile, Thread, Verification } from './model'

export interface ProfileFinding {
  id: string
  label: string
  value: string
  sources: string[]
  review: Verification
}

export function accountProfile(state: AppState, caseFile: CaseFile, thread: Thread) {
  const incoming = thread.messages.filter(message => message.author === 'Counterpart')
  const sources = incoming.map(message => message.id)
  const claims = thread.indicators.filter(item => item.type === 'Location')
  const links = caseAssociations(state, caseFile.id).filter(item => item.threadIds.includes(thread.id)).flatMap(item => {
    const counterpart = state.threads.find(other => other.id === item.threadIds.find(id => id !== thread.id))
    if (!counterpart) return []
    return [{ ...item, counterpart }]
  })
  const relatedIds = new Set(links.filter(link => link.tier === 'Exact' && link.decision !== 'Rejected').map(link => link.counterpart.id))
  const otherClaims = state.threads.filter(other => relatedIds.has(other.id)).flatMap(other => other.indicators.filter(item => item.type === 'Location' && item.review !== 'Rejected'))
  const findings: ProfileFinding[] = []
  function finding(id: string, label: string, value: string, evidence: string[]) {
    return { id, label, value, sources: [...new Set(evidence)], review: state.profileReviews?.[`${thread.id}/${id}`] ?? 'Pending' as const }
  }
  const payments = thread.indicators.filter(item => ['UPI ID', 'Wallet', 'Bank account', 'Payment reference'].includes(item.type))
  const promotion = incoming.find(message => /triple|reward|scheme|advertised/i.test(message.body))
  if (promotion) findings.push(finding('promotion', 'Promotional claims', 'The account described a return, reward, or advertised scheme.', [promotion.id]))
  if (payments.length) findings.push(finding('payment', 'Payment references', 'Payment details appear in the original records.', payments.flatMap(item => item.sources)))
  const contradictions: (ProfileFinding & { claimIds: [string, string] })[] = []
  for (const claim of claims.filter(item => item.review !== 'Rejected')) {
    for (const other of otherClaims) {
      if (claim.value.trim().toLowerCase() === other.value.trim().toLowerCase()) continue
      contradictions.push({
        ...finding(`location/${claim.id}/${other.id}`, 'Conflicting location claims', `${claim.value} and ${other.value} were stated by accounts with a shared indicator.`, [...claim.sources, ...other.sources]),
        claimIds: [claim.id, other.id],
      })
    }
  }
  const questions = [
    ...contradictions.filter(item => item.review !== 'Rejected').map(item => ({ text: `What original records could corroborate the location claims? ${item.value}`, sources: item.sources })),
    ...(!thread.indicators.some(item => ['Name', 'Alias'].includes(item.type)) && sources.length ? [{ text: 'What source records corroborate the account’s disclosed name or alias?', sources }] : []),
    ...payments.filter(item => item.type === 'Wallet' && !thread.indicators.some(indicator => indicator.type === 'Network')).map(item => ({ text: `Which network is documented for wallet reference ${item.value}?`, sources: item.sources })),
  ]
  const assessment = {
    category: caseFile.category,
    stage: payments.length ? 'Payment reference disclosed' : promotion ? 'Promotion' : 'Undetermined',
    reason: payments.length ? 'The proposed stage follows from payment identifiers captured in source records.'
      : promotion ? 'The original message contains a reward or scheme claim.'
      : 'The case category is a starting hypothesis. Additional source records are needed.',
    sources: [...new Set([...findings.flatMap(item => item.sources), ...sources])],
    verification: state.fraudReviews[thread.id] ?? 'Pending' as Verification,
  }
  const reviews = [...thread.indicators.map(item => item.review), ...findings.map(item => item.review), ...contradictions.map(item => item.review), assessment.verification]
  const status = !incoming.length || reviews.every(item => item === 'Pending') ? 'Draft' : reviews.some(item => item !== 'Accepted') ? 'Under review' : 'Verified'
  return { assessment, claims, links, findings, contradictions, questions, status }
}
