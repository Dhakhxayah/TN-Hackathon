import { caseAssociations, categories } from './model'
import type { AppState, CaseFile, Thread, Verification } from './model'

export interface ProfileFinding {
  id: string
  label: string
  value: string
  sources: string[]
  review: Verification
}

const signals: [string, RegExp, string][] = [
  [categories[0], /\b(?:invest(?:ment|ing)?|trading|forex|guaranteed returns?|double your money|stock tips?)\b/i, 'Compare the promised returns with the published investment terms.'],
  [categories[1], /\b(?:job offer|recruit(?:ment|er)|hiring|interview|vacancy|employment|salary)\b/i, 'Verify the vacancy and recruiter through the employer’s official directory.'],
  [categories[2], /\b(?:tasks?|missions?|like videos?|rate products?|review products?|complete orders?)\b/i, 'Check the stated task rewards and withdrawal conditions against the published terms.'],
  [categories[3], /\b(?:order|shop|seller|delivery|listing|shipping|product|refund|return policy)\b/i, 'Compare the listing, delivery terms and refund policy with the authorized storefront.'],
  [categories[4], /\b(?:customer (?:care|support)|help ?desk|support agent|service centre|support team)\b/i, 'Check the claimed support role against the provider’s published contact channels.'],
  [categories[5], /\b(?:loan|lender|credit approval|borrow|emi|disbursement)\b/i, 'Compare the quoted charges with the lender’s published schedule.'],
  [categories[6], /\b(?:prize|lottery|cashback|reward|advance fee|processing fee|unlock fee)\b/i, 'Verify the advertised benefit and any stated charges against the official terms.'],
]

const paymentRequest = /\b(?:pay|transfer|send|deposit|charge|fee|top up|recharge)\b/i
const unusualTerms = /\b(?:upfront|advance|before|unlock|release|withdraw|refundable|security|processing|personal|different|another|urgent|immediately|today|tax|activation)\b/i

function narrative(text: string) {
  const clean = text.replace(/https?:\/\/\S+|\S+@\S+|\b(?:email|contact|phone)\b/gi, '')
  return new Set(clean.toLowerCase().match(/[a-z]{4,}/g)?.filter(word =>
    !['that', 'this', 'with', 'your', 'will', 'have', 'from', 'about', 'they', 'please', 'there', 'their', 'then'].includes(word)))
}

export function accountProfile(state: AppState, caseFile: CaseFile, thread: Thread) {
  const incoming = thread.messages.filter(message => message.author === 'Counterpart')
  const sources = incoming.filter(message => !message.sealedHash && message.body !== '[Sensitive message withheld]').map(message => message.id)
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
  const payments = thread.indicators.filter(item => item.review !== 'Rejected' && ['UPI ID', 'Wallet', 'Bank account', 'Payment reference'].includes(item.type))
  const promotion = incoming.find(message => /triple|reward|scheme|advertised/i.test(message.body))
  if (promotion) findings.push(finding('promotion/' + promotion.id, 'Promotional claims', 'The account described a return, reward, or advertised scheme.', [promotion.id]))
  if (payments.length) findings.push(finding('payment/' + payments.map(item => item.id).join('/'), 'Payment references', 'Payment details appear in the original records.', payments.flatMap(item => item.sources)))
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
  const evidence = incoming.filter(message => sources.includes(message.id))
  for (const item of thread.modelFindings ?? []) {
    if (!sources.includes(item.source)) continue
    findings.push(finding('ollama/' + item.source, 'AI inference · ' + item.category, item.quote, [item.source]))
  }
  const requests = evidence.filter(message => paymentRequest.test(message.body) && unusualTerms.test(message.body) &&
    !/\b(?:no (?:advance |upfront )?(?:fee|payment|deposit)|do not pay|never pay|no need to pay|fee is waived)\b/i.test(message.body))
  for (const request of requests) {
    findings.push(finding('request/' + request.id, 'Possible unusual payment request',
      'A payment or fee appears alongside an urgency, advance-payment or release condition.', [request.id]))
  }
  const others = state.threads.filter(other => other.caseId === thread.caseId)
  for (const message of evidence) {
    const words = narrative(message.body)
    if (words.size < 4) continue
    for (const other of others) {
      const previous = other.messages.find(candidate => {
        if (candidate.author !== 'Counterpart' || candidate.id === message.id ||
            (other === thread && other.messages.indexOf(candidate) >= other.messages.indexOf(message))) return false
        const terms = narrative(candidate.body)
        const shared = [...words].filter(word => terms.has(word)).length
        return shared >= 4 && shared / Math.max(words.size, terms.size) >= 0.65
      })
      if (previous) findings.push(finding('repeat/' + message.id + '/' + previous.id, 'Repeated narrative',
        other === thread ? 'Similar wording appears earlier in this conversation.' : 'Similar wording appears in ' + other.counterpart + ' on ' + other.platform + '.',
        [previous.id, message.id]))
    }
  }
  const lastClaims = new Map<string, typeof thread.indicators[number]>()
  for (const item of thread.indicators) {
    if (item.review === 'Rejected' || !['Location', 'Name', 'Alias', 'Scheme', 'Associate', 'Product', 'Service', 'Fee'].includes(item.type)) continue
    const prior = lastClaims.get(item.type)
    lastClaims.set(item.type, item)
    if (!prior || prior.value === item.value || prior.sources[0] === item.sources[0]) continue
    contradictions.push({
      ...finding('change/' + prior.id + '/' + item.id, 'Changed ' + item.type.toLowerCase() + ' claim',
        prior.value + ' → ' + item.value, [...prior.sources, ...item.sources]),
      claimIds: [prior.id, item.id],
    })
  }
  const hypotheses = signals.flatMap(([category, pattern, check]) => {
    const matches = evidence.filter(message => pattern.test(message.body))
    if (!matches.length) return []
    return [{ category, check, sources: matches.map(message => message.id) }]
  })
  const questions = [
    ...hypotheses.map(item => ({ text: item.check, sources: item.sources })),
    ...requests.map(item => ({ text: 'Check whether the stated fee or release condition is documented in the public terms.', sources: [item.id] })),
    ...findings.filter(item => item.label === 'Repeated narrative' && item.review !== 'Rejected').map(item =>
      ({ text: 'Compare the repeated wording with the original listings and check for independent corroboration.', sources: item.sources })),
    ...contradictions.filter(item => item.review !== 'Rejected').map(item => ({ text: `Which original records could corroborate these claims? ${item.value}`, sources: item.sources })),
    ...(!thread.indicators.some(item => ['Name', 'Alias'].includes(item.type)) && sources.length ? [{ text: 'Check whether the public listing identifies its publisher.', sources }] : []),
    ...payments.filter(item => item.type === 'Wallet' && !thread.indicators.some(indicator => indicator.type === 'Network')).map(item => ({ text: `Which network is documented for wallet reference ${item.value}?`, sources: item.sources })),
  ]
  const uniqueQuestions = new Map<string, { text: string; sources: string[] }>()
  for (const item of questions) {
    const prior = uniqueQuestions.get(item.text)
    uniqueQuestions.set(item.text, { text: item.text, sources: [...new Set([...(prior?.sources ?? []), ...item.sources])] })
  }
  const assessment = {
    category: hypotheses.map(item => item.category).join(' / ') || 'Undetermined',
    stage: requests.length ? 'Payment condition stated' : payments.length ? 'Payment reference disclosed' : promotion ? 'Promotion' : 'Undetermined',
    reason: hypotheses.length ? 'Possible patterns based on the wording of the cited messages. ' + hypotheses.map(item => item.check).join(' ')
      : 'No specific fraud pattern identified. Review the original statements for further context.',
    sources: [...new Set([...hypotheses.flatMap(item => item.sources), ...requests.map(item => item.id), ...payments.flatMap(item => item.sources)])],
    verification: state.fraudReviews[thread.id] ?? 'Pending' as Verification,
  }
  const reviews = [...thread.indicators.map(item => item.review), ...findings.map(item => item.review), ...contradictions.map(item => item.review), assessment.verification]
  const status = !incoming.length || reviews.every(item => item === 'Pending') ? 'Draft' : reviews.some(item => item !== 'Accepted') ? 'Under review' : 'Verified'
  return { hypotheses, assessment, claims, links, findings, contradictions, questions: [...uniqueQuestions.values()], status }
}

export function nextFocus(state: AppState, thread: Thread) {
  const profile = accountProfile(state, state.cases.find(file => file.id === thread.caseId)!, thread)
  const latest = thread.messages.filter(message => message.author === 'Counterpart' && !message.historical).at(-1)
  const relevant = (item: ProfileFinding) => item.review !== 'Rejected' && !!latest && item.sources.includes(latest.id)
  const change = profile.contradictions.find(item => relevant(item) && item.id.startsWith('change/'))
  if (change) return { topic: change.label, instruction: 'Ask which version of the public listing is current. Clarify the changed claim without quoting identifiers.', sources: change.sources }
  const request = profile.findings.find(item => relevant(item) && item.id.startsWith('request/'))
  if (request) return { topic: request.label, instruction: 'Ask what the public terms say about the fee or release condition.', sources: request.sources }
  if (thread.platform === 'E-commerce' && latest && thread.messages.length > 1 && thread.messages.at(-2)?.author !== 'Counterpart') {
    const terms = [
      { pattern: /\breturns?\b/i, topic: 'Return conditions', instruction: 'Ask which products qualify for returns.' },
      { pattern: /\bwarranty\b/i, topic: 'Warranty exclusions', instruction: 'Ask which types of damage the warranty covers.' },
      { pattern: /\bdelivery\b/i, topic: 'Delivery conditions', instruction: 'Ask if the delivery terms vary by location.' },
    ]
    const term = terms.find(item => item.pattern.test(latest.body))
    if (term) return { topic: term.topic, instruction: term.instruction, sources: [latest.id] }
  }
  const match = profile.links.find(item => item.decision !== 'Rejected' && latest && item.sources.includes(latest.id))
  if (match) return { topic: match.label, instruction: 'Ask which public listing describes the offer. Do not mention other accounts or identifiers.', sources: match.sources }
  const pattern = profile.hypotheses.find(item => latest && item.sources.includes(latest.id))
  return { topic: pattern?.category ?? 'New statement', instruction: pattern?.check ?? 'Clarify the new public terms.', sources: latest ? [latest.id] : [] }
}
