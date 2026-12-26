import { randomBytes } from 'node:crypto'
import { once } from 'node:events'
import { existsSync, mkdirSync, writeFileSync } from 'node:fs'
import { homedir } from 'node:os'
import { join } from 'node:path'
import { createInterface } from 'node:readline/promises'
import { Writable } from 'node:stream'

const directory = join(homedir(), '.case-trace')
const file = join(directory, 'messenger.env')

async function prompt(label, hidden = false) {
  const output = hidden ? new Writable({ write(chunk, encoding, done) { done() } }) : process.stdout
  const input = createInterface({ input: process.stdin, output, terminal: true, historySize: 0 })
  if (hidden) process.stdout.write(label)
  try {
    return (await input.question(hidden ? '' : label)).trim()
  } finally {
    input.close()
    process.stdin.pause()
    if (hidden) console.log()
  }
}

async function setup() {
  if (!process.stdin.isTTY || !process.stdout.isTTY) throw new Error('Run in a private terminal.')
  if (existsSync(file)) throw new Error('messenger.env already exists. Move it before starting another setup.')
  const account = await prompt('Facebook Page ID: ')
  const token = await prompt('Page access token (hidden): ', true)
  const secret = await prompt('App Secret (hidden): ', true)
  if (!/^\d+$/.test(account) || !/^[\w.-]+$/.test(token) || !/^[a-f0-9]{32}$/i.test(secret)) {
    throw new Error('Check the Page ID, Page access token and App Secret.')
  }
  const verify = randomBytes(24).toString('hex')
  process.env.CASE_TRACE_META_SECRET = secret
  process.env.CASE_TRACE_META_VERIFY = verify
  const { checkAccount, metaServer, parseMeta, providerError, inspectPageToken } = await import('../server/connectors.js')
  console.log('Checking the Page ID and access token with Meta…')
  await checkAccount({ platform: 'Messenger', account, token }).catch(async error => {
    const detail = providerError('Messenger', error)
    if (detail.includes('does not match')) {
      throw new Error('The token belongs to a different account. Use the Page ID and Page access token from the same CASE TRACE row in Messenger API Settings.')
    }
    if (detail.includes('App Secret proof rejected')) {
      throw new Error(detail + '. Use the App Secret from the same app that generated the Page access token.')
    }
    if (detail.includes('Authentication failed') || detail.includes('Access token rejected')) {
      throw new Error(detail + '. Generate a fresh Page access token in Messenger API Settings.')
    }
    if (detail.includes('Permission denied') || detail.includes('missing permissions') || detail.includes('Invalid request parameter')) {
      console.log(detail)
      const appId = await prompt('App ID from App settings > Basic (press Enter to skip): ')
      if (!appId) throw new Error('Page access check failed.')
      if (!/^\d+$/.test(appId)) throw new Error('The App ID must be numeric.')
      const diagnosis = await inspectPageToken(appId, token, account).catch(error => providerError('Token check', error))
      throw new Error(diagnosis)
    }
    throw new Error(detail)
  })
  const marker = 'CASE TRACE ' + randomBytes(6).toString('hex')
  let saved = false
  const server = metaServer(payload => {
    if (saved) return
    if (payload.object !== 'page' || !payload.entry?.some(entry => entry.id === account)) {
      console.log('Signed event received for a different object or Page. Check the Page subscription.')
      return
    }
    for (const entry of payload.entry ?? []) {
      if (entry.id !== account) continue
      for (const event of entry.messaging ?? []) {
        const counterpart = event.sender?.id
        if (event.message?.text !== marker || !/^\d+$/.test(counterpart) || counterpart === account) continue
        const channel = { platform: 'Messenger', account, counterpart }
        if (!parseMeta(payload, [channel]).some(item => item.body === marker)) continue
        mkdirSync(directory, { recursive: true, mode: 0o700 })
        writeFileSync(file, [
          'CASE_TRACE_PAGE_ID=' + account, 'CASE_TRACE_PAGE_TOKEN=' + token,
          'CASE_TRACE_META_SECRET=' + secret, 'CASE_TRACE_META_VERIFY=' + verify,
          'CASE_TRACE_MESSENGER_USER=' + counterpart, '',
        ].join('\n'), { mode: 0o600, flag: 'wx' })
        saved = true
        console.log('Saved private Messenger configuration to ' + file)
        server.close()
        return
      }
    }
    console.log('Signed Page event received. Send the exact setup message from the approved tester’s private Messenger chat.')
  }, () => {}, message => console.log(message))
  await once(server, 'listening').catch(error => {
    if (error.code === 'EADDRINUSE') throw new Error('The webhook port is busy. Stop the other listener and retry.')
    throw error
  })
  console.log('Page identity verified. Local webhook listening at http://127.0.0.1:' + server.address().port + '/webhook')
  console.log('Use your public HTTPS tunnel URL followed by /webhook as the callback.')
  console.log('Paste this Verify token into Meta only: ' + verify)
  console.log('Verify and save the callback, then subscribe the Page to messages.')
  console.log('Have your approved tester send this exact text to the Page in Messenger: ' + marker)
  console.log('Waiting for the signed test message. Keep this terminal open.')
}

setup().catch(error => {
  console.error(error.message)
  process.exitCode = 1
})
