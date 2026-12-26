import { makeIndicator, uid } from './model'
import type { Indicator, Message, Thread } from './model'

export const sensitive = /\b(?:o[.\s-]*t[.\s-]*p|pass(?:word|code|phrase)s?|pwd|pins?(?![ -]?code\s*(?:is\s+|[:=]\s*)?[1-9]\d{2}\s?\d{3}\b)|cvv|secret|credentials?|recovery phrase|(?:verification|security|login|authentication|one[- ]time|2fa|sms) (?:code|password|number|passcode)|one[- ]time password|(?:auth|access|reset|confirmation|two[- ]factor) code)\b|^\s*\d{4,8}\s*$/i

export function normalize(type: string, value: string) {
  const clean = value.trim().replace(/\s+/g, ' ')
  if (type === 'Phone') {
    const digits = clean.replace(/\D/g, '')
    if (!digits) return ''
    return '+' + (digits.length === 10 ? '91' : '') + digits
  }
  if (type === 'Wallet') return /^(?:0x|bc1)/i.test(clean) ? clean.toLowerCase() : clean
  if (type === 'Network' || type === 'IFSC') return clean.toUpperCase()
  if (type === 'Fee') return clean.replace(/^(?:₹|rs\.?|inr)\s*/i, 'INR ').replaceAll(',', '')
  if (type === 'Website' || type === 'Profile URL') {
    try {
      return new URL(/^https?:\/\//i.test(clean) ? clean : 'https://' + clean).href
    } catch {
      return clean
    }
  }
  if (type === 'WhatsApp ID' && /^\+?[\d -]+$/.test(clean)) return normalize('Phone', clean)
  if (type === 'Platform account' || type === 'Telegram ID' || type === 'WhatsApp ID' || type === 'Username') return clean.toLowerCase().replace(/^@/, '')
  return clean.toLowerCase()
}

export function extractIndicators(message: Message) {
  const found = new Map<string, Indicator>()
  const add = (type: string, raw: string, claim = false) => {
    const value = normalize(type, raw)
    const key = type + ':' + value
    if (!found.has(key)) {
      const item = makeIndicator(message, type, value, claim ? 'Unverified claim' : 'Observed identifier')
      found.set(key, { ...item, id: uid(), raw })
    }
  }
  // Consume longer tokens first to avoid matching a handle inside an email or URL.
  let text = message.body
  function take(type: string, pattern: RegExp) {
    text = text.replace(pattern, (raw, capture) => {
      add(type, typeof capture === 'string' ? capture : raw)
      return ' '
    })
  }
  text = text.replace(/https?:\/\/[^\s<>"']+|\b(?:[\w-]+\.)+[a-z]{2,}(?:\/[^\s<>"']*)?/gi, (raw, offset, input) => {
    if (input[offset - 1] === '@' || input[offset + raw.length] === '@') return raw
    const value = raw.replace(/[.,;:!?)]*$/, '')
    try {
      const url = new URL(normalize('Website', value))
      const profile = /^(?:www\.)?(?:t\.me|instagram\.com|facebook\.com|x\.com|twitter\.com|wa\.me)$/.test(url.hostname) && url.pathname !== '/'
      add(profile ? 'Profile URL' : 'Website', value)
      add('Domain', url.hostname)
      return ' '
    } catch {
      return raw
    }
  })
  take('Email', /\b[\w.+-]+@[\w-]+(?:\.[\w-]+)+\b/g)
  take('UPI ID', /\b[\w.-]+@[a-z][a-z0-9-]*\b(?!\.\w)/gi)
  take('Wallet', /\b(?:T-DEMO-WALLET-[A-Z0-9-]+|0x[a-fA-F0-9]{40}|T[1-9A-HJ-NP-Za-km-z]{33}|bc1[a-z0-9]{25,59}|[13][1-9A-HJ-NP-Za-km-z]{25,34})\b/g)
  take('Network', /\b(?:TRC20|ERC20|BEP20|Bitcoin|Ethereum|Solana)\b/gi)
  const identifiers: [string, RegExp][] = [
    ['Platform account', /\b(?:instagram|facebook|messenger|x|twitter) (?:account|handle|username)\s*(?:is\b|[:=])?\s*(@?[\w.-]+\b)/gi],
    ['Telegram ID', /\b(?:telegram (?:id|handle|username)|tg id|telegram(?=\s+@))\s*(?:is|[:=])?\s*(@?[\w-]+)/gi],
    ['WhatsApp ID', /\bwhatsapp (?:number|id)\s*(?:is\b|[:=])?\s*(\+?\d[\d -]{8,16}\d)/gi],
    ['WhatsApp ID', /\bwhatsapp (?:id|number|handle)\s*(?:is|[:=])?\s*(@?[\w-]+)/gi],
    ['Bank account', /\b(?:bank (?:account(?: number)?|reference)|account (?:number|no\.?))\s*(?:is\b|[:=])?\s*([\w-]*\d[\w-]*)/gi],
    ['IFSC', /\b[A-Z]{4}0[A-Z0-9]{6}\b/gi],
    ['Payment reference', /\b(?:payment (?:reference|ref)|transaction id|utr)\s*(?:is\b|[:=])?\s*([\w-]+)/gi],
    ['Listing ID', /\blisting id\s*(?:is\b|[:=])?\s*([\w-]+)/gi],
    ['Digital ID', /\b(?:device|order|customer|user|account|seller) id\s*(?:is\b|[:=])?\s*([\w-]+)/gi],
  ]
  for (const [type, pattern] of identifiers) take(type, pattern)
  take('Username', /(?:^|\s)(@[\w.]+\b)/g)
  take('Phone', /(?<![\w-])(?:\+?91[ -]?)?[6-9]\d{4}[ -]?\d{5}\b|\+\d{11,15}\b/g)
  const claims: [string, RegExp][] = [
    ['Scheme', /\b(?:the scheme is called|the scheme is named|advertised plan)\s+([^,;.!?\n]+)/gi],
    ['Name', /\b(?:my name is\s+|(?:seller )?name\s*[:=]\s*|(?:i am|i['’]m)\s+)([^,;.!?\n]+)/gi],
    ['Alias', /\b(?:alias|also known as|go by|people call me)\s*(?:is\b|[:=])?\s*([^,;.!?\n]+)/gi],
    ['Location', /\b(?:based in|located in|office in|location|operating from|(?:i am|i['’]m|we are|we['’]re) from|(?:i|we) (?:live|work|operate) in)\s*(?:is\b|[:=])?\s*([^,;.!?\n]+)/gi],
    ['Associate', /\b(?:associate|partner|organisation|organization|company|work with|working with)\s*(?:is\b|[:=])?\s*([^,;.!?\n]+)/gi],
    ['Scheme', /\b(?:scheme|plan)\s*(?!is (?:called|named)\b)(?:is\b|[:=])?\s*([^,;.!?\n]+)/gi],
    ['Product', /\b(?:product|we sell)\s*(?:is\b|[:=])?\s*([^,;.!?\n]+)/gi],
    ['Service', /\b(?:service|we offer)\s*(?:is\b|[:=])?\s*([^,;.!?\n]+)/gi],
  ]
  for (const [type, pattern] of claims) {
    for (const match of text.matchAll(pattern)) {
      const value = match[1].split(/\s+(?:and|with|at|uses|is|in|by|from|here|speaking|now|today|but)\b/i)[0].trim()
      if (type === 'Name') {
        if (!/^\p{L}[\p{L}\p{M}'’-]*(?:\s+\p{L}[\p{L}\p{M}'’-]*){0,3}$/u.test(value)) continue
        if (/^(?:i am|i['’]m)/i.test(match[0])) {
          if (!/^\p{Lu}/u.test(value) || /^(?:\w+ing|based|located|from|here|ready|available|interested|happy|sorry|sure|online|busy|waiting|not|the|your)\b/i.test(value)) continue
        }
      }
      if (value && value.length <= 80 && !/^(?:the|a|an|to|for|of|with|is|was|are|will|can)\b/i.test(value)) add(type, value, true)
    }
  }
  for (const match of text.matchAll(/\bfee\s*(?:is(?: now)?|was|now|of|:|=|has (?:increased|changed) to)?\s*((?:₹|rs\.?|inr)\s*\d[\d,]*(?:\.\d{1,2})?)\b/gi)) {
    add('Fee', match[1], true)
  }
  return [...found.values()]
}

const exactTypes = new Set(['Phone', 'UPI ID', 'Wallet', 'Email', 'Bank account', 'Telegram ID', 'WhatsApp ID',
  'Payment reference', 'Profile URL', 'Website', 'Listing ID'])
const weakTypes = new Set(['Platform account', 'Name', 'Alias', 'Location', 'Associate', 'Scheme', 'Product', 'Service', 'Domain', 'Username'])

export function compareIndicators(indicators: Indicator[], other: Pick<Thread, 'indicators'>) {
  return indicators.flatMap(item => {
    if ((!exactTypes.has(item.type) && !weakTypes.has(item.type)) || item.review === 'Rejected') return []
    const value = normalize(item.type, item.value)
    const match = other.indicators.find(candidate => candidate.type === item.type &&
      candidate.review !== 'Rejected' && normalize(candidate.type, candidate.value) === value)
    if (!match) return []
    const tier = exactTypes.has(item.type) ? 'Exact' as const : 'Weak' as const
    return [{ tier, value, label: 'Shared ' + item.type.toLowerCase(), sources: [...item.sources, ...match.sources] }]
  })
}
