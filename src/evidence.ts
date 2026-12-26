import { reportClues } from './clues'
import type { AppState, CaseFile, ExportItem, Message } from './model'
import { approvalExpired, caseAssociations, connectionStatus, conversationStatus, isLocalChannel, platforms, simulatedMessenger, timestamp, uid } from './model'
import { accountProfile } from './profile'

export async function sha256(input: BufferSource | string) {
  if (!crypto.subtle) throw new Error('Evidence hashing requires localhost or HTTPS.')
  const bytes = typeof input === 'string' ? new TextEncoder().encode(input) : input
  const hash = await crypto.subtle.digest('SHA-256', bytes)
  return Array.from(new Uint8Array(hash), byte => byte.toString(16).padStart(2, '0')).join('')
}

export function chainInput({ id, threadId, author, body, at, delivery, platformId, platformTime, attachmentIds, page, sealedHash, historical, interaction }: Message, previous: string) {
  return JSON.stringify({ id, threadId, author, body, at, delivery, previous, platformId, platformTime, attachmentIds, page, sealedHash, historical, interaction })
}

export async function buildChain(records: Message[]) {
  const chain: { id: string; previous: string; hash: string }[] = []
  let previous = '0'.repeat(64)
  for (const message of records) {
    const hash = await sha256(chainInput(message, previous))
    chain.push({ id: message.id, previous, hash })
    previous = hash
  }
  return chain
}

export type Format = 'PDF' | 'CSV' | 'XLSX' | 'JSON'

export function evidenceMessages(threads: AppState['threads']) {
  return threads.flatMap(thread => thread.messages).sort((a, b) => Date.parse(a.at) - Date.parse(b.at))
}

export function reportData(state: AppState, caseFile: CaseFile, includePending: boolean, threadId?: string) {
  const caseThreads = state.threads.filter(item => item.caseId === caseFile.id)
  const threads = caseThreads.filter(item => {
    if (threadId) return item.id === threadId
    if (!caseFile.liveDemo || item.messages.length || item.indicators.length || item.annotations.length || item.followups?.length) return true
    return item.status !== 'Out of scope' && !isLocalChannel(item.platform)
  })
  const threadIds = new Set(threads.map(thread => thread.id))
  const messages = evidenceMessages(threads).map(message => ({
    ...message, deliveryUpdate: state.deliveryUpdates?.[message.id],
  }))
  const indicators = threads.flatMap(item => item.indicators).filter(item => includePending || item.review === 'Accepted')
  const associations = caseAssociations(state, caseFile.id).filter(item => item.threadIds.some(id => threadIds.has(id)) && (includePending || item.decision === 'Approved'))
  const archiveMatches = includePending ? (state.archiveMatches ?? []).filter(item =>
    messages.some(message => message.id === item.sources[0])) : []
  const approvals = state.events.filter(item => item.caseId === caseFile.id && item.kind === 'Approval')
  const clues = reportClues(state, caseFile.id, threadId).filter(item => includePending || item.status !== 'Needs review')
  const clueIds = new Set(clues.map(item => item.clue.id))
  const actions = state.events.filter(item => (item.caseId === caseFile.id || (item.kind === 'Control' && !item.caseId)) &&
    (!item.threadId || threadIds.has(item.threadId)) && (!item.clueId || clueIds.has(item.clueId)))
  const profiles = threads.map(thread => ({ thread, ...accountProfile(state, caseFile, thread) }))
  const classification = profiles.filter(item => includePending || item.assessment.verification === 'Accepted').map(({ thread, assessment }) => ({
    account: thread.counterpart, ...assessment,
  }))
  const findings = profiles.flatMap(({ thread, findings, contradictions }) =>
    [...findings, ...contradictions].filter(item => includePending || item.review === 'Accepted').map(item => ({ ...item, account: thread.counterpart })))
  const recommendations = profiles.flatMap(({ thread, questions }) => questions
    .filter(question => includePending || [...findings, ...classification].some(item =>
      item.account === thread.counterpart && question.sources.every(id => item.sources.includes(id))))
    .map(question => ({ ...question, account: thread.counterpart, threadId: thread.id })))
  const expired = approvalExpired(caseFile)
  const approval = expired ? 'Expired' : caseFile.approval
  const accountRows = threads.map(item => {
    const connection = connectionStatus(state, item)
    const integration = caseFile.liveDemo || isLocalChannel(item.platform) ? connection.status : platforms[item.platform].state
    const status = conversationStatus(state, caseFile, item)
    const detail = [item.status === 'Manual' && 'Manual control', item.status === 'Out of scope' && item.status,
      item.status === 'Awaiting approval' && item.status, expired && 'Approval expired', state.paused && 'Case paused',
      caseFile.liveDemo && item.messages.length >= caseFile.maxMessages && 'Message limit reached'].filter(Boolean).join(' · ')
    return {
      id: item.id, platform: item.platform, counterpart: item.counterpart, account: item.account,
      integration, checkedAt: connection.checkedAt, connectionDetail: caseFile.liveDemo ? connection.detail : '',
      status, detail, contact: item.contact,
      confirmedAt: actions.find(event => event.threadId === item.id && event.label === 'Tester receipt confirmed')?.at,
    }
  })
  const extraSourceIds = new Set([
    ...[associations, indicators, findings, classification, recommendations].flatMap(items => items.flatMap(item => item.sources)),
    ...clues.flatMap(item => item.clue.sources),
    ...actions.flatMap(item => item.sources ?? []),
  ])
  messages.forEach(item => extraSourceIds.delete(item.id))
  const linkedRecords = evidenceMessages(caseThreads).filter(item => extraSourceIds.has(item.id)).map(message => ({
    ...message, deliveryUpdate: state.deliveryUpdates?.[message.id],
  }))
  const reportThreads = threads.map(thread => ({ ...thread, indicators: thread.indicators.filter(item => indicators.includes(item)) }))
  return { threads: reportThreads, accountRows, approval, messages, indicators, associations, archiveMatches, approvals, actions, classification, findings, recommendations, clues, linkedRecords }
}

function line(text: string, sources: string[] = []) { return { text, sources } }

export function consolidate(state: AppState, caseFile: CaseFile, includePending: boolean, threadId?: string, { showCaseReference = true } = {}) {
  const data = reportData(state, caseFile, includePending, threadId)
  return [
    { title: 'Case information', lines: [[showCaseReference ? caseFile.ref : '', caseFile.category, caseFile.investigator].filter(Boolean).join(' | '), `Objective: ${caseFile.objective}`, `Engagement approval: ${data.approval}`, caseFile.maxMessages + ' messages per conversation · ' + caseFile.maxHours + ' hours', caseFile.complaintRef ?? '', caseFile.references, caseFile.background].filter(Boolean).map(text => line(text)) },
    { title: 'Platforms and accounts involved', lines: data.accountRows.map(item => {
      const label = item.platform === simulatedMessenger ? item.platform : `${item.platform} (${caseFile.liveDemo ? 'TEST' : 'SIMULATED'})`
      return line([label, 'Counterpart: ' + item.counterpart, 'Engaging account: ' + item.account,
        'Integration: ' + item.integration, item.connectionDetail, item.checkedAt && 'Checked: ' + item.checkedAt,
        'Conversation: ' + item.status, item.detail, item.contact, item.confirmedAt && 'Tester confirmed receipt: ' + item.confirmedAt].filter(Boolean).join(' | '))
    }) },
    { title: 'Conversation summary and timeline', lines: [...data.messages.map(item => line(`${item.at} | ${item.author} | ${item.delivery}${item.deliveryUpdate ? " → " + item.deliveryUpdate.status : ""}`, [item.id])), ...data.actions.map(item => line(`${item.at} | ${item.actor} | ${item.label} | ${item.detail}`, item.sources))] },
    { title: 'Extracted investigative identifiers', lines: data.indicators.map(item => line(`${item.type}: ${item.value} | ${item.classification} | ${item.corrected ? 'Investigator correction | ' : ''}${item.review}${item.note ? ` | Investigator note: ${item.note}` : ''}`, item.sources)) },
    { title: 'Correlated accounts and shared indicators', lines: data.associations.map(item => line(`${item.threadIds.map(id => state.threads.find(thread => thread.id === id)?.counterpart ?? id).join(' / ')} | ${item.label}: ${item.value} | ${item.tier} | ${item.decision}`, item.sources)) },
    ...(data.archiveMatches.length ? [{ title: 'Potential matches in prior records', lines: data.archiveMatches.map(item =>
      line([item.caseRef, item.platform, item.label, item.value, item.tier, item.original].join(' | '), item.sources)) }] : []),
    { title: 'Suggested fraud classifications', lines: [...data.classification.map(item => line(`${item.account} | ${item.category} | ${item.stage} | ${item.verification} | ${item.reason}`, item.sources)), ...data.findings.map(item => line(`${item.account} | ${item.label}: ${item.value} | ${item.review}`, item.sources))] },
    { title: 'Supporting messages and evidence references', lines: [...data.messages, ...data.linkedRecords].map(item => line([item.body, item.platformId, item.platformTime, item.page, item.historical ? 'Imported history' : '', item.interaction, item.sealedHash, item.attachmentIds?.join(', ')].filter(Boolean).join(' | '), [item.id])) },
    { title: 'Unverified information requiring further examination', lines: includePending
      ? [...data.indicators.filter(item => item.review === 'Pending').map(item => line(`${item.type}: ${item.value}`, item.sources)),
        ...data.associations.filter(item => item.decision === 'Pending' || item.decision === 'Needs evidence').map(item => line(`${item.label}: ${item.value}`, item.sources))]
      : [line('Export filtered to accepted findings.')] },
    { title: 'Investigative follow-up and remarks', lines: [
      ...data.recommendations.map(item => line(item.account + ' | ' + item.text, item.sources)),
      ...data.clues.map(({ clue, status, note }) => line([`${status} | ${clue.title}`, clue.finding, clue.nextStep, note].filter(Boolean).join(' | '), clue.sources)),
      ...data.threads.flatMap(item => [...item.annotations, ...item.followups ?? []].map(text => line(text))),
    ] },
  ]
}

const spreadsheetCell = (value: string) => /^[=+\-@\t\r\n]/.test(value) ? `'${value}` : value
const csvCell = (value: string) => `"${spreadsheetCell(value).replaceAll('"', '""')}"`

export async function generateExport(state: AppState, caseFile: CaseFile, format: Format, includePending: boolean, threadId?: string) {
  const data = reportData(state, caseFile, includePending, threadId)
  const sections = format === 'PDF' ? consolidate(state, caseFile, includePending, threadId) : []
  const at = timestamp()
  const ref = caseFile.ref.replaceAll(/[^a-z0-9_-]/gi, '_')
  const name = `${ref}-${format === 'JSON' ? 'evidence' : 'report'}-${at.replaceAll(/[^0-9]/g, '').slice(0, 17)}.${format.toLowerCase()}`
  let bytes: ArrayBuffer
  let mime: string
  const includesSimulation = [...data.messages, ...data.linkedRecords].some(item => item.interaction === simulatedMessenger)
  const mode = !caseFile.liveDemo ? 'SIMULATED' : includesSimulation
    ? 'AUTHORIZED TEST ENVIRONMENT · INCLUDES SIMULATED MESSENGER'
    : 'AUTHORIZED TEST ENVIRONMENT'
  const scope = [['Case reference', caseFile.ref], ['Mode', mode], ['Exported', at], ['Engagement approval', data.approval], ['Objective', caseFile.objective], ['Complaint', caseFile.complaintRef ?? ''], ['References', caseFile.references]]
  const accounts = [['Conversation', 'Platform', 'Counterpart', 'Engaging account', 'Integration', 'Conversation status', 'Contact mode', 'Connection detail', 'Last checked', 'Conversation detail', 'Tester confirmation'],
    ...data.accountRows.map(item => [item.id, item.platform, item.counterpart, item.account, item.integration, item.status, item.contact, item.connectionDetail, item.checkedAt ?? '', item.detail, item.confirmedAt ?? ''])]
  const records = [['Message ID', 'Conversation', 'Timestamp', 'Author', 'Delivery', 'Original text', 'Platform ID', 'Platform time', 'Page', 'Attachments', 'Interaction', 'Sealed record hash'], ...[...data.messages, ...data.linkedRecords].map(item => [item.id, item.threadId, item.at, item.author, item.deliveryUpdate?.status ?? item.delivery, item.body, item.platformId ?? '', item.platformTime ?? '', item.page ?? '', item.attachmentIds?.join(', ') ?? '', item.interaction ?? '', item.sealedHash ?? ''])]
  const indicators = [['Identifier', 'Type', 'Classification', 'Verification', 'Evidence', 'Investigator note', 'Correction', 'Original extraction'], ...data.indicators.map(item => [item.value, item.type, item.classification, item.review, item.sources.join(', '), item.note ?? '', item.corrected ? 'Investigator correction' : '', item.raw ?? ''])]
  const associations = [['Account A', 'Account B', 'Shared indicator', 'Match', 'Decision', 'Evidence'], ...data.associations.map(item => [...item.threadIds, item.value, item.tier, item.decision, item.sources.join(', ')])]
  const archived = [['Prior case', 'Platform', 'Indicator', 'Value', 'Match', 'Evidence', 'Archived source'],
    ...data.archiveMatches.map(item => [item.caseRef, item.platform, item.label, item.value, item.tier, item.sources.join(', '), item.original])]
  const classifications = [['Account', 'Category', 'Stage', 'Assessment', 'Verification', 'Evidence'], ...data.classification.map(item => [item.account, item.category, item.stage, item.reason, item.verification, item.sources.join(', ')])]
  const findings = [['Account', 'Finding', 'Assessment', 'Verification', 'Evidence'], ...data.findings.map(item => [item.account, item.label, item.value, item.review, item.sources.join(', ')])]
  const recommendations = [['Account', 'Suggested follow-up', 'Evidence'], ...data.recommendations.map(item => [item.account, item.text, item.sources.join(', ')])]
  const remarks = [['Conversation', 'Type', 'Text'], ...data.threads.flatMap(item => [...item.annotations.map(note => [item.id, 'Annotation', note]), ...(item.followups ?? []).map(question => [item.id, 'Follow-up', question])])]
  const clues = [['Clue', 'Status', 'Finding', 'Next check', 'Investigator note', 'Evidence'], ...data.clues.map(({ clue, status, note }) => [
    clue.title, status, clue.finding, clue.nextStep, note ?? '', clue.sources.join(' | '),
  ])]
  const actions = [['Timestamp', 'Actor', 'Action', 'Details', 'Evidence'], ...data.actions.map(item => [item.at, item.actor, item.label, item.detail, item.sources?.join(', ') ?? ''])]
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
    write(`${mode} | Exported ${at}`, 10)
    for (const section of sections) {
      if (y > 266) { doc.addPage(); y = 20 }
      y += 5
      write(section.title, 12, true)
      if (!section.lines.length) write('No records in scope.', 10)
      for (const entry of section.lines) write(entry.sources.length ? `${entry.text} [${entry.sources.join(', ')}]` : entry.text, 10)
    }
    bytes = doc.output('arraybuffer')
    mime = 'application/pdf'
  } else if (format === 'XLSX') {
    const xlsx = await import('xlsx')
    const book = xlsx.utils.book_new()
    for (const [title, rows] of Object.entries({ Case: scope, Accounts: accounts, Messages: records, Indicators: indicators, Associations: associations, ...(data.archiveMatches.length && { Archived: archived }), Classifications: classifications, Findings: findings, Recommendations: recommendations, Clues: clues, Remarks: remarks, Audit: actions })) {
      xlsx.utils.book_append_sheet(book, xlsx.utils.aoa_to_sheet(rows), title)
    }
    bytes = xlsx.write(book, { type: 'array', bookType: 'xlsx' }) as ArrayBuffer
    mime = 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'
  } else if (format === 'CSV') {
    const rows = [
      ['Record type', 'Case reference', 'Record ID', 'Type', 'Value', 'Status', 'Evidence references'],
      ['Case', caseFile.ref, caseFile.id, caseFile.category, caseFile.objective, data.approval, ''],
      ...data.accountRows.map(item => ['Account', caseFile.ref, item.id, item.platform, [item.counterpart, item.account, item.integration, item.contact,
        item.connectionDetail, item.checkedAt, item.detail, item.confirmedAt && 'Tester confirmed receipt: ' + item.confirmedAt].filter(Boolean).join(' | '), item.status, '']),
      ...[...data.messages, ...data.linkedRecords].map(item => ['Message', caseFile.ref, item.id, item.author, item.body, item.deliveryUpdate?.status ?? item.delivery, [item.id, item.at, item.platformId, item.platformTime, item.page, item.historical ? 'Imported history' : '', item.interaction, item.sealedHash, item.attachmentIds?.join(', ')].filter(Boolean).join(' | ')]),
      ...data.indicators.map(item => ['Indicator', caseFile.ref, item.id, item.type, item.value, item.review, item.sources.join(' | ')]),
      ...data.associations.map(item => ['Association', caseFile.ref, item.id, item.tier, item.value, item.decision, item.sources.join(' | ')]),
      ...data.archiveMatches.map(item => ['Prior record match', caseFile.ref, item.caseRef, item.label, item.value, item.tier, item.sources.join(' | ')]),
      ...data.classification.map(item => ['Classification', caseFile.ref, item.account, item.category, `${item.stage} | ${item.reason}`, item.verification, item.sources.join(' | ')]),
      ...data.findings.map(item => ['Finding', caseFile.ref, item.account, item.label, item.value, item.review, item.sources.join(' | ')]),
      ...data.clues.map(({ clue, status, note }) => ['Clue', caseFile.ref, clue.id, clue.title, [clue.finding, clue.nextStep, note].filter(Boolean).join(' | '), status, clue.sources.join(' | ')]),
      ...data.recommendations.map(item => ['Suggested follow-up', caseFile.ref, item.threadId, item.account, item.text, 'Pending', item.sources.join(' | ')]),
      ...remarks.slice(1).map(([id, type, value]) => ['Remark', caseFile.ref, id, type, value, '', '']),
      ...data.actions.map(item => ['Audit', caseFile.ref, item.id, item.actor, item.at + ' | ' + item.detail, item.label, item.sources?.join(' | ') ?? '']),
    ]
    bytes = new TextEncoder().encode(rows.map(row => row.map(csvCell).join(',')).join('\r\n')).buffer
    mime = 'text/csv;charset=utf-8'
  } else {
    const chain = state.evidenceChain?.filter(entry => data.messages.some(message => message.id === entry.id)) ?? await buildChain(data.messages)
    const payload = { case: caseFile, exportedAt: at, mode, ...data, chain }
    bytes = new TextEncoder().encode(JSON.stringify(payload, null, 2)).buffer
    mime = 'application/json'
  }
  const item: ExportItem = { id: uid(), caseId: caseFile.id, name, at, hash: await sha256(bytes), size: bytes.byteLength, clueIds: data.clues.map(item => item.clue.id) }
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
