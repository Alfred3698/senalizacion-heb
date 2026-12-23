export type Role = 'BDM' | 'Integridad' | 'Etiquetas'
export type Day = 'captura' | 'martes' | 'noche' | 'miercoles'
export type Status = 'Nuevo' | 'En revisión' | 'Aprobado' | 'Rechazado' | 'Publicado'
export type BatchAction = 'submit' | 'submitValid' | 'approve' | 'reject' | 'publish'
export type Row = {
  line: number
  sku: string
  department: string
  store: string
  storeName: string
  description?: string
  upc?: string
  planogram?: string
  storeStatus?: string
  catalogVerified?: boolean
  supplier?: string
  issue?: string
}
export type Batch = {
  id: string
  name: string
  createdAt: string
  creator: string
  status: Status
  rows: Row[]
  excludedCount?: number
  comments?: string
  approver?: string
}
// El estatus de la configuración pertenece al alta de un SKU en una sucursal, no al lote.
export type LabelConfiguration = { status: number; changedAt?: string }
export type Movement = {
  id: string
  batch: string
  row: Row
  action: 'Alta' | 'Baja'
  date: string
  reason: string
  configuration?: LabelConfiguration
}
export type State = { batches: Batch[]; movements: Movement[] }
export const keyFor = (row: Row) => row.sku + ':' + row.store
export const activeItems = (movements: Movement[]) => {
  const active = new Map<string, Movement>()
  for (const movement of movements) {
    const key = keyFor(movement.row)
    if (movement.action === 'Alta') active.set(key, movement)
    else active.delete(key)
  }
  return active
}

export function reconcileLabelStatuses(state: State): State {
  const exits: Movement[] = []
  for (const entry of activeItems(state.movements).values()) {
    if (entry.configuration?.status !== 5) continue
    const changedAt = entry.configuration.changedAt
    exits.push({
      id: entry.id + ':baja', batch: entry.batch, row: entry.row, action: 'Baja',
      date: changedAt && Number.isFinite(Date.parse(changedAt)) ? changedAt : '',
      reason: 'STAR · Estatus 5',
    })
  }
  return exits.length ? { ...state, movements: [...state.movements, ...exits] } : state
}
