import { randomBytes, scryptSync, timingSafeEqual } from 'node:crypto'
import { existsSync, readFileSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'

const lifetime = 8 * 60 * 60
const cookie = 'case_trace_session'

function credential(password) {
  const salt = randomBytes(16).toString('hex')
  return { salt, hash: scryptSync(password, salt, 64).toString('hex') }
}

export function createSessions(directory, onEnd) {
  const file = join(directory, 'accounts.json')
  const sessions = new Map()
  const needsSetup = () => !existsSync(file)
  function setup(input) {
    const { investigator, administrator } = input
    if (![investigator, administrator].every(value => typeof value === 'string' && value.length >= 10 && value.length <= 128 && value.trim()) ||
        investigator === administrator) return false
    const accounts = { Investigator: credential(investigator), Administrator: credential(administrator) }
    writeFileSync(file, JSON.stringify(accounts), { flag: 'wx', mode: 0o600 })
    return true
  }

  function authenticate({ role, password }) {
    if (!['Investigator', 'Administrator'].includes(role) || typeof password !== 'string' || password.length > 128 || needsSetup()) return false
    const account = JSON.parse(readFileSync(file, 'utf8'))[role]
    return timingSafeEqual(scryptSync(password, account.salt, 64), Buffer.from(account.hash, 'hex'))
  }

  function get(request) {
    const value = request.headers.cookie?.split(';').map(part => part.trim()).find(part => part.startsWith(cookie + '='))
    return sessions.get(value?.slice(cookie.length + 1))
  }

  function end(session) {
    if (!session) return
    clearTimeout(session.timer)
    sessions.delete(session.id)
    onEnd(session)
  }

  function signIn(request, response, role) {
    end(get(request))
    const id = randomBytes(32).toString('hex')
    const session = { id, role, timer: setTimeout(() => end(session), lifetime * 1000) }
    session.timer.unref()
    sessions.set(id, session)
    response.setHeader('Set-Cookie', cookie + '=' + id + '; HttpOnly; SameSite=Strict; Path=/api/live; Max-Age=' + lifetime)
  }

  function signOut(request, response) {
    end(get(request))
    response.setHeader('Set-Cookie', cookie + '=; HttpOnly; SameSite=Strict; Path=/api/live; Max-Age=0')
  }

  return { needsSetup, setup, authenticate, get, signIn, signOut, close: () => sessions.forEach(end) }
}
