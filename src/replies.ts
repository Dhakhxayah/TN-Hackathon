import type { Indicator, Thread } from './model'

// A small multinomial Naive Bayes model trained on synthetic examples.
// The output classes are approved follow-up questions, not free-form text.
const examples = [
  { question: 'Which network does that wallet reference use?', samples: [
    'wallet address token transfer', 'crypto wallet chain', 'digital wallet reference', 'wallet blockchain deposit',
  ] },
  { question: 'What name is displayed alongside that payment ID?', samples: [
    'payment ID UPI transfer', 'UPI payment handle', 'payment identifier payee account', 'UPI address payment listing',
  ] },
  { question: 'Which public listing includes those contact details?', samples: [
    'phone number contact', 'email contact address', 'phone mobile contact', 'email reach phone',
  ] },
  { question: 'Which public terms describe the withdrawal conditions?', samples: [
    'withdrawal frozen account', 'withdraw funds locked', 'withdrawal blocked balance', 'withdraw cash freeze',
  ] },
  { question: 'What does the public listing say about that fee?', samples: [
    'fee charge commission', 'fee tax processing', 'fee deposit charges', 'fee required service charge',
  ] },
  { question: 'Where are the advertised returns documented?', samples: [
    'guaranteed returns investment', 'profit double money', 'returns interest reward', 'profit investment promised',
  ] },
  { question: 'Which public listing describes the offer?', samples: [
    'offer product listing', 'listing website details', 'offer online promotion', 'listing service information',
  ] },
]

function words(text: string): string[] {
  return text.toLowerCase().match(/[a-z]+/g) ?? []
}

const vocabulary = new Set(examples.flatMap(item => item.samples.flatMap(words)))
const classes = examples.map(({ question, samples }) => {
  const tokens = samples.flatMap(words)
  const counts = new Map<string, number>()
  for (const token of tokens) counts.set(token, (counts.get(token) ?? 0) + 1)
  return { question, counts, total: tokens.length }
})

export function selectReply(thread: Thread, body: string, indicators: Indicator[]) {
  const previous = thread.messages.filter(item => item.author === 'Counterpart').slice(-2)
  const asked = new Set(thread.messages.filter(item => item.author !== 'Counterpart').map(item => item.body))
  const features = words(body + ' ' + indicators.map(item => item.type).join(' '))
  const context = previous.flatMap(item => words(item.body))
  const hasNetwork = [...thread.indicators, ...indicators].some(item => item.type === 'Network')
  const candidates = classes.filter(item => !asked.has(item.question) && !(hasNetwork && item === classes[0]))
  const score = (item: typeof classes[number], tokens: string[]) => tokens.reduce((sum, word) => {
    if (!vocabulary.has(word)) return sum
    return sum + Math.log(((item.counts.get(word) ?? 0) + 1) / (item.total + vocabulary.size))
  }, 0)
  const ranked = candidates.map(item => ({ question: item.question, score: score(item, features) + 0.25 * score(item, context) }))
  ranked.sort((a, b) => b.score - a.score)
  if (!ranked.length) return 'What additional public documentation is available?'
  if (!features.concat(context).some(word => vocabulary.has(word))) {
    return candidates.find(item => item === classes[6])?.question ?? 'What additional public documentation is available?'
  }
  return ranked[0].question
}
