import type { Format } from './evidence'

export async function liveRequest(path: string, data: object) {
  const response = await fetch('/api/live/' + path, {
    method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(data),
  })
  if (!response.ok) throw new Error((await response.json()).error)
  return response
}

export async function liveExport(caseId: string, format: Format, includePending: boolean, threadId?: string) {
  const response = await liveRequest('export', { caseId, format, includePending, threadId })
  const id = response.headers.get('X-File-Id')!
  const name = response.headers.get('X-File-Name')!
  const hash = response.headers.get('X-SHA256')!
  const at = response.headers.get('X-Exported-At')!
  const blob = await response.blob()
  return { blob, item: { id, caseId, name, hash, at, size: blob.size } }
}
