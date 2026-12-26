import { createHash } from 'node:crypto'
import { existsSync, mkdirSync, readFileSync, readdirSync, renameSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import { chainInput, evidenceMessages } from '../src/evidence.ts'
import { compareIndicators, extractIndicators } from '../src/extraction.ts'
import { timestamp, uid } from '../src/model.ts'

function entry(message, previous) {
  const hash = createHash('sha256').update(chainInput(message, previous)).digest('hex')
  return { id: message.id, previous, hash }
}

export function appendEvidence(state) {
  const chain = [...state.evidenceChain ?? []]
  const recorded = new Set(chain.map(item => item.id))
  for (const message of evidenceMessages(state.threads)) {
    if (recorded.has(message.id)) continue
    chain.push(entry(message, chain.at(-1)?.hash ?? '0'.repeat(64)))
    recorded.add(message.id)
  }
  return { ...state, evidenceChain: chain }
}

export function verifyEvidence(state, simulate = false) {
  const records = evidenceMessages(state.threads)
  const messages = new Map(records.map(message => [message.id, message]))
  const chain = state.evidenceChain
  if (!Array.isArray(chain) || chain.length !== records.length || messages.size !== records.length) return false
  let previous = '0'.repeat(64)
  for (const saved of chain) {
    const message = messages.get(saved.id)
    if (!message || saved.previous !== previous) return false
    const candidate = simulate && previous === '0'.repeat(64) ? { ...message, body: message.body + ' [demo alteration]' } : message
    if (entry(candidate, previous).hash !== saved.hash) return false
    messages.delete(saved.id)
    previous = saved.hash
  }
  return true
}

export function createRecords(directory, newCase) {
  const file = join(directory, 'current.json')
  const read = () => JSON.parse(readFileSync(file, 'utf8'))
  function save(state) {
    const temporary = join(directory, uid() + '.tmp')
    writeFileSync(temporary, JSON.stringify(state), { mode: 0o600, flag: 'wx' })
    renameSync(temporary, file)
  }

  function load() {
    mkdirSync(directory, { recursive: true, mode: 0o700 })
    if (!existsSync(file)) {
      const state = newCase()
      save(state)
      return state
    }
    const state = read()
    if (state.evidenceChain === undefined) {
      const migrated = appendEvidence({ ...state, caseAccess: true })
      migrated.events.unshift({
        id: uid(), at: timestamp(), actor: 'Server', kind: 'Evidence', caseId: state.cases[0].id,
        label: 'Legacy evidence baseline created', detail: 'Earlier messages were hashed during migration.',
      })
      save(migrated)
      return migrated
    }
    return state
  }

  function archive(state) {
    writeFileSync(join(directory, state.cases[0].ref + '.json'), JSON.stringify(state), { mode: 0o600, flag: 'wx' })
  }
  function matches(state) {
    const results = []
    for (const record of state.priorRecords ?? []) {
      const indicators = extractIndicators({ id: record.source, body: record.original })
      for (const thread of state.threads) {
        for (const match of compareIndicators(thread.indicators, { indicators })) {
          results.push({ ...match, caseRef: record.caseRef, platform: record.platform, original: record.original })
        }
      }
    }
    for (const name of readdirSync(directory).filter(name => /^LIVE-[A-F0-9]{8}\.json$/.test(name))) {
      const prior = JSON.parse(readFileSync(join(directory, name), 'utf8'))
      if (!verifyEvidence(prior)) continue
      for (const other of prior.threads) {
        for (const thread of state.threads) {
          for (const match of compareIndicators(thread.indicators, other)) {
            if (results.some(item => item.label === match.label && item.value === match.value && item.sources[1] === match.sources[1])) continue
            const source = other.messages.find(message => message.id === match.sources[1])
            if (source) results.push({ ...match, caseRef: prior.cases[0].ref, platform: other.platform, original: source.body })
          }
        }
      }
    }
    return results
  }
  return { read, save, load, archive, matches }
}
