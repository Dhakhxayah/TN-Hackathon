import { createCipheriv, createDecipheriv, createHash, randomBytes } from 'node:crypto'
import { existsSync, mkdirSync, readFileSync, readdirSync, statSync, unlinkSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'

const retention = 30 * 86400000
const digest = bytes => createHash('sha256').update(bytes).digest('hex')

export function createVault(directory) {
  const folder = join(directory, 'sealed')
  const keyFile = join(folder, 'key')
  function key() {
    if (!existsSync(keyFile)) {
      mkdirSync(folder, { recursive: true, mode: 0o700 })
      writeFileSync(keyFile, randomBytes(32), { mode: 0o600, flag: 'wx' })
    }
    return readFileSync(keyFile)
  }

  function seal(id, body) {
    const nonce = randomBytes(12)
    const cipher = createCipheriv('aes-256-gcm', key(), nonce)
    cipher.setAAD(Buffer.from(id))
    const ciphertext = Buffer.concat([cipher.update(body, 'utf8'), cipher.final()])
    const bytes = Buffer.concat([nonce, cipher.getAuthTag(), ciphertext])
    const hash = digest(bytes)
    writeFileSync(join(folder, hash), bytes, { mode: 0o600, flag: 'wx' })
    return hash
  }

  function original(message) {
    const file = join(folder, message.sealedHash)
    if (Date.now() - Date.parse(message.at) >= retention || !existsSync(file)) return
    const bytes = readFileSync(file)
    if (digest(bytes) !== message.sealedHash) throw new Error('Sealed evidence failed verification')
    const cipher = createDecipheriv('aes-256-gcm', readFileSync(keyFile), bytes.subarray(0, 12))
    cipher.setAAD(Buffer.from(message.id))
    cipher.setAuthTag(bytes.subarray(12, 28))
    return Buffer.concat([cipher.update(bytes.subarray(28)), cipher.final()]).toString('utf8')
  }

  function expire() {
    if (!existsSync(folder)) return
    for (const name of readdirSync(folder)) {
      if (!/^[a-f0-9]{64}$/.test(name)) continue
      const file = join(folder, name)
      if (Date.now() - statSync(file).mtimeMs >= retention) unlinkSync(file)
    }
  }
  expire()
  const timer = setInterval(expire, 3600000)
  timer.unref()
  return { seal, original, close: () => clearInterval(timer) }
}
