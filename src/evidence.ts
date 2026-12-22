import type { AppState, CaseFile, ExportItem, Message } from './model'
import { platforms, timestamp, uid } from './model'
import { accountProfile } from './profile'

export async function sha256(input: BufferSource | string) {
  if (!crypto.subtle) throw new Error('Evidence hashing requires localhost or HTTPS.')
  const bytes = typeof input === 'string' ? new TextEncoder().encode(input) : input
  const hash = await crypto.subtle.digest('SHA-256', bytes)
  return Array.from(new Uint8Array(hash), byte => byte.toString(16).padStart(2, '0')).join('')
}

export async function buildChain(records: Message[]) {
  const chain: { id: string; previous: string; hash: string }[] = []
  let previous = '0'.repeat(64)
  for (const { id, threadId, author, body, at, delivery } of records) {
    const hash = await sha256(JSON.stringify({ id, threadId, author, body, at, delivery, previous }))
    chain.push({ id, previous, hash })
    previous = hash
  }
  return chain
}

export type Format = 'PDF' | 'CSV' | 'XLSX' | 'JSON'

export function reportData(state: AppState, caseFile: CaseFile, includePending: boolean, threadId?: string) {
  const threads = state.threads.filter(item => item.caseId === caseFile.id && (!threadId || item.id === threadId))
  const threadIds = new Set(threads.map(thread => thread.id))
  const messages = threads.flatMap(item => item.messages).sort((a, b) => Date.parse(a.at) - Date.parse(b.at))
  const indicators = threads.flatMap(item => item.indicators).filter(item => includePending || item.review === 'Accepted')
  const associations = state.associations.filter(item => item.threadIds.some(id => threadIds.has(id)) && (includePending || item.decision === 'Approved'))
  const approvals = state.events.filter(item => item.caseId === caseFile.id && item.kind === 'Approval')
  const actions = state.events.filter(item => (item.caseId === caseFile.id || (item.kind === 'Control' && !item.caseId)) && (!threadId || !item.threadId || item.threadId === threadId))
  const profiles = threads.map(thread => ({ thread, ...accountProfile(state, caseFile, thread) }))
  const classification = profiles.filter(item => includePending || item.assessment.verification === 'Accepted').map(({ thread, assessment }) => ({
    account: thread.counterpart, ...assessment,
  }))
  const findings = profiles.flatMap(({ thread, findings, contradictions }) =>
    [...findings, ...contradictions].filter(item => includePending || item.review === 'Accepted').map(item => ({ ...item, account: thread.counterpart })))
  const accountRows = threads.map(item => ({
    id: item.id, platform: item.platform, counterpart: item.counterpart, account: item.account,
    integration: platforms[item.platform].state, status: item.status, contact: item.contact,
  }))
  const extraSourceIds = new Set(associations.flatMap(item => item.sources))
  messages.forEach(item => extraSourceIds.delete(item.id))
  const linkedRecords = state.threads.flatMap(item => item.messages).filter(item => extraSourceIds.has(item.id))
  return { threads, accountRows, messages, indicators, associations, approvals, actions, classification, findings, linkedRecords }
}

export function consolidate(state: AppState, caseFile: CaseFile, includePending: boolean, threadId?: string) {
  const data = reportData(state, caseFile, includePending, threadId)
  return [
    { title: 'Case information', lines: [`${caseFile.ref} | ${caseFile.category} | ${caseFile.investigator}`, `Objective: ${caseFile.objective}`, `Engagement approval: ${caseFile.approval}`, caseFile.background].filter(Boolean) },
    { title: 'Platforms and accounts involved', lines: data.accountRows.map(item => `${item.platform} (SIMULATED) | Counterpart: ${item.counterpart} | Engaging account: ${item.account} | Integration: ${item.integration} | Conversation: ${item.status} | ${item.contact}`) },
    { title: 'Conversation summary and timeline', lines: [...data.messages.map(item => `${item.at} | ${item.author} | ${item.delivery} | [${item.id}]`), ...data.actions.map(item => `${item.at} | ${item.actor} | ${item.label} | ${item.detail}`)] },
    { title: 'Extracted investigative identifiers', lines: data.indicators.map(item => `${item.type}: ${item.value} | ${item.classification} | ${item.review} [${item.sources.join(', ')}]${item.note ? ` | Investigator note: ${item.note}` : ''}`) },
    { title: 'Correlated accounts and shared indicators', lines: data.associations.map(item => `${item.threadIds.map(id => state.threads.find(thread => thread.id === id)?.counterpart ?? id).join(' / ')} | ${item.label}: ${item.value} | ${item.tier} | ${item.decision} [${item.sources.join(', ')}]`) },
    { title: 'Suggested fraud classifications', lines: [...data.classification.map(item => `${item.account} | ${item.category} | ${item.stage} | ${item.verification} | ${item.reason} [${item.sources.join(', ')}]`), ...data.findings.map(item => `${item.account} | ${item.label}: ${item.value} | ${item.review} [${item.sources.join(', ')}]`)] },
    { title: 'Supporting messages and evidence references', lines: [...data.messages, ...data.linkedRecords].map(item => `[${item.id}] ${item.body}`) },
    { title: 'Unverified information requiring further examination', lines: includePending
      ? [...data.indicators.filter(item => item.review === 'Pending').map(item => `${item.type}: ${item.value} [${item.sources.join(', ')}]`),
        ...data.associations.filter(item => item.decision === 'Pending' || item.decision === 'Needs evidence').map(item => `${item.label}: ${item.value}`)]
      : ['Export filtered to accepted findings.'] },
    { title: 'Investigative follow-up and remarks', lines: ['Review supporting messages before relying on a finding.', ...data.threads.flatMap(item => [...item.annotations, ...item.followups ?? []])] },
  ]
}

const spreadsheetCell = (value: string) => /^[=+\-@\t\r\n]/.test(value) ? `'${value}` : value
const csvCell = (value: string) => `"${spreadsheetCell(value).replaceAll('"', '""')}"`

export async function generateExport(state: AppState, caseFile: CaseFile, format: Format, includePending: boolean, threadId?: string) {
  const data = reportData(state, caseFile, includePending, threadId)
  const sections = consolidate(state, caseFile, includePending, threadId)
  const at = timestamp()
  const ref = caseFile.ref.replaceAll(/[^a-z0-9_-]/gi, '_')
  const name = `${ref}-${format === 'JSON' ? 'evidence' : 'report'}-${at.replaceAll(/[^0-9]/g, '').slice(0, 17)}.${format.toLowerCase()}`
  let bytes: ArrayBuffer
  let mime: string
  const scope = [['Case reference', caseFile.ref], ['Mode', 'SIMULATED'], ['Exported', at], ['Objective', caseFile.objective]]
  const accounts = [['Conversation', 'Platform', 'Counterpart', 'Engaging account', 'Integration', 'Conversation status', 'Contact mode'], ...data.accountRows.map(item => [item.id, item.platform, item.counterpart, item.account, item.integration, item.status, item.contact])]
  const records = [['Message ID', 'Conversation', 'Timestamp', 'Author', 'Delivery', 'Original text'], ...[...data.messages, ...data.linkedRecords].map(item => [item.id, item.threadId, item.at, item.author, item.delivery, item.body])]
  const indicators = [['Identifier', 'Type', 'Classification', 'Verification', 'Evidence', 'Investigator note'], ...data.indicators.map(item => [item.value, item.type, item.classification, item.review, item.sources.join(', '), item.note ?? ''])]
  const associations = [['Account A', 'Account B', 'Shared indicator', 'Match', 'Decision', 'Evidence'], ...data.associations.map(item => [...item.threadIds, item.value, item.tier, item.decision, item.sources.join(', ')])]
  const classifications = [['Account', 'Category', 'Stage', 'Assessment', 'Verification', 'Evidence'], ...data.classification.map(item => [item.account, item.category, item.stage, item.reason, item.verification, item.sources.join(', ')])]
  const findings = [['Account', 'Finding', 'Assessment', 'Verification', 'Evidence'], ...data.findings.map(item => [item.account, item.label, item.value, item.review, item.sources.join(', ')])]
  const remarks = [['Conversation', 'Type', 'Text'], ...data.threads.flatMap(item => [...item.annotations.map(note => [item.id, 'Annotation', note]), ...(item.followups ?? []).map(question => [item.id, 'Follow-up', question])])]
  const actions = [['Timestamp', 'Actor', 'Action', 'Details'], ...data.actions.map(item => [item.at, item.actor, item.label, item.detail])]
  if (format === 'PDF') {
    const { jsPDF } = await import('jspdf')
    const doc = new jsPDF()
    doc.setProperties({ title: `Investigation report - ${caseFile.ref}` })
    let y = 20
    function write(text: string, size: number, bold = false) {
      doc.setFont('helvetica', bold ? 'bold' : 'normal')
      doc.setFontSize(size)
      const lines: string[] = doc.splitTextToSize(text, 174)
      for (const line of lines) {
        if (y > 277) { doc.addPage(); y = 20 }
        doc.text(line, 18, y)
        y += size >= 15 ? 8 : 5.5
      }
    }
    write('Investigation report', 19, true)
    write(`SIMULATED | Exported ${at}`, 10)
    for (const section of sections) {
      if (y > 266) { doc.addPage(); y = 20 }
      y += 5
      write(section.title, 12, true)
      for (const line of section.lines.length ? section.lines : ['No records in scope.']) write(line, 10)
    }
    bytes = doc.output('arraybuffer')
    mime = 'application/pdf'
  } else if (format === 'XLSX') {
    const xlsx = await import('xlsx')
    const book = xlsx.utils.book_new()
    for (const [title, rows] of Object.entries({ Case: scope, Accounts: accounts, Messages: records, Indicators: indicators, Associations: associations, Classifications: classifications, Findings: findings, Remarks: remarks, Audit: actions })) {
      xlsx.utils.book_append_sheet(book, xlsx.utils.aoa_to_sheet(rows), title)
    }
    bytes = xlsx.write(book, { type: 'array', bookType: 'xlsx' }) as ArrayBuffer
    mime = 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'
  } else if (format === 'CSV') {
    const rows = [
      ['Record type', 'Case reference', 'Record ID', 'Type', 'Value', 'Status', 'Evidence references'],
      ['Case', caseFile.ref, caseFile.id, caseFile.category, caseFile.objective, caseFile.approval, ''],
      ...data.accountRows.map(item => ['Account', caseFile.ref, item.id, item.platform, `${item.counterpart} | ${item.account} | ${item.integration} | ${item.contact}`, item.status, '']),
      ...[...data.messages, ...data.linkedRecords].map(item => ['Message', caseFile.ref, item.id, item.author, item.body, item.delivery, item.id]),
      ...data.indicators.map(item => ['Indicator', caseFile.ref, item.id, item.type, item.value, item.review, item.sources.join(' | ')]),
      ...data.associations.map(item => ['Association', caseFile.ref, item.id, item.tier, item.value, item.decision, item.sources.join(' | ')]),
      ...data.classification.map(item => ['Classification', caseFile.ref, item.account, item.category, `${item.stage} | ${item.reason}`, item.verification, item.sources.join(' | ')]),
      ...data.findings.map(item => ['Finding', caseFile.ref, item.account, item.label, item.value, item.review, item.sources.join(' | ')]),
      ...remarks.slice(1).map(([id, type, value]) => ['Remark', caseFile.ref, id, type, value, '', '']),
      ...data.actions.map(item => ['Audit', caseFile.ref, item.id, item.actor, item.detail, item.label, '']),
    ]
    bytes = new TextEncoder().encode(rows.map(row => row.map(csvCell).join(',')).join('\r\n')).buffer
    mime = 'text/csv;charset=utf-8'
  } else {
    const chain = await buildChain(data.messages)
    const payload = { case: caseFile, exportedAt: at, mode: 'SIMULATED', ...data, chain }
    bytes = new TextEncoder().encode(JSON.stringify(payload, null, 2)).buffer
    mime = 'application/json'
  }
  const item: ExportItem = { id: uid(), caseId: caseFile.id, name, at, hash: await sha256(bytes), size: bytes.byteLength }
  return { item, blob: new Blob([bytes], { type: mime }) }
}

export function download(blob: Blob, name: string) {
  const url = URL.createObjectURL(blob)
  const link = document.createElement('a')
  link.href = url
  link.download = name
  document.body.append(link)
  link.click()
  link.remove()
  window.setTimeout(() => URL.revokeObjectURL(url), 10_000)
}
