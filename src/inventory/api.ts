import type { BatchAction, Role, State } from './model'

type Result = { state: State; id?: string; existing?: boolean }
const unavailable = 'No se pudo conectar con el servidor de cargas. Comprueba que el backend esté en ejecución.'

async function request(path: string, role: Role, init: RequestInit = {}): Promise<Result> {
  const headers = new Headers(init.headers)
  headers.set('X-PSE-Role', role)
  let response: Response
  try {
    response = await fetch('/api/' + path, { ...init, headers, cache: 'no-store' })
  } catch {
    throw new Error(unavailable)
  }
  if (response.status === 413) throw new Error('El tamaño máximo es de 2 MB.')
  const data = await response.json().catch(() => null)
  if (!response.ok || !data?.state) throw new Error(data?.error || unavailable)
  return data
}

export const getInventory = (role: Role) => request('inventory', role)
export const uploadBatch = (file: File, role: Role) => request('batches', role, {
  method: 'POST', body: file, headers: { 'X-File-Name': encodeURIComponent(file.name) },
})
export const applyAction = (id: string, action: BatchAction, role: Role, comments?: string) =>
  request('batches/' + id, role, {
    method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ action, comments }),
  })
export const discardDraft = (id: string, role: Role) => request('batches/' + id, role, { method: 'DELETE' })
