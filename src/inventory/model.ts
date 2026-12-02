export type Role = 'BDM' | 'Integridad' | 'Etiquetas'
export type Day = 'captura' | 'martes' | 'noche' | 'miercoles'
export type Status = 'Nuevo' | 'En revisión' | 'Aprobado' | 'Rechazado' | 'Publicado'
export type CancelReason = 'Entrada en recibo STAR' | 'Cut-in comercial'
export type Row = {
  line: number
  sku: string
  department: string
  store: string
  storeName: string
  description?: string
  upc?: string
  planogram?: string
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
  comments?: string
  approver?: string
}
export type Movement = { id: string; batch: string; row: Row; action: 'Alta' | 'Baja'; date: string; reason: string }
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

export function transition(state: State, id: string, action: 'submit' | 'approve' | 'reject' | 'publish', role: Role, day: Day, date: string, comments = '', actor: string = role): State {
  const batch = state.batches.find(item => item.id === id)
  if (!batch) throw new Error('La carga ya no está disponible.')
  const rules = {
    submit: { from: 'Nuevo', to: 'En revisión', role: 'BDM', day: 'captura' },
    approve: { from: 'En revisión', to: 'Aprobado', role: 'Integridad', day: 'martes' },
    reject: { from: 'En revisión', to: 'Rechazado', role: 'Integridad', day: 'martes' },
    publish: { from: 'Aprobado', to: 'Publicado', role: 'Etiquetas', day: 'noche' },
  } as const
  const rule = rules[action]
  if (role !== rule.role) throw new Error('El perfil actual no tiene permiso para esta acción.')
  if (batch.status === rule.to) return state
  if (batch.status !== rule.from || day !== rule.day) throw new Error('La carga no está en el estado o ventana de operación correspondiente.')
  if (action === 'submit' && (!batch.rows.length || batch.rows.some(row => row.issue))) throw new Error('Corrige las filas con errores antes de enviar la carga.')
  if (action === 'reject' && !comments.trim()) throw new Error('Escribe un comentario para indicar el motivo del rechazo.')
  const next: Batch = { ...batch, status: rule.to }
  if (action === 'approve' || action === 'reject') {
    next.comments = comments.trim()
    next.approver = actor
  }
  const active = activeItems(state.movements)
  const movements = [...state.movements]
  if (action === 'publish') {
    for (const row of batch.rows) {
      const key = keyFor(row)
      if (active.has(key)) continue
      const movement: Movement = { id: id + ':' + key, batch: id, row, action: 'Alta', date, reason: 'Lote TAG' }
      active.set(key, movement)
      movements.push(movement)
    }
  }
  return { batches: state.batches.map(item => item.id === id ? next : item), movements }
}

export function cancel(state: State, id: string, reason: CancelReason, role: Role, date: string): State {
  if (role !== 'Etiquetas') throw new Error('Usa el perfil Etiquetas para registrar la baja.')
  const original = state.movements.find(event => event.id === id && event.action === 'Alta')
  if (!original || activeItems(state.movements).get(keyFor(original.row))?.id !== id) return state
  return { ...state, movements: [...state.movements, { ...original, id: id + ':baja', action: 'Baja', date, reason }] }
}

function isValidUpc(upc: string) {
  if (!/^\d{12}$/.test(upc)) return false
  return [...upc].reduce((sum, digit, index) => sum + Number(digit) * (index % 2 === 0 ? 3 : 1), 0) % 10 === 0
}

export function validateRows(matrix: unknown[][]): Row[] {
  const asText = (value: unknown) => String(value ?? '').trim()
  const headers = (matrix[0] ?? []).map(value => asText(value).normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase())
  const columns = ['articulo', 'departamento', 'sucursal', 'nombre'].map(name => headers.indexOf(name))
  if (columns.some(index => index < 0)) throw new Error('Faltan columnas. Usa Articulo, Departamento, Sucursal y Nombre.')
  const optionalColumns = ['descripcion', 'upc', 'planograma', 'proveedor'].map(name => headers.indexOf(name))
  const seen = new Set<string>()
  const rows: Row[] = []
  for (const [index, cells] of matrix.slice(1).entries()) {
    const [sku, department, store, storeName] = columns.map(column => asText(cells[column]))
    const [description, upc, planogram, supplier] = optionalColumns.map(column => asText(cells[column]))
    if (![sku, department, store, storeName, description, upc, planogram, supplier].some(Boolean)) continue
    const key = sku + ':' + store
    let issue = ''
    if (!/^\d{1,16}$/.test(sku) || !/^\d{1,10}$/.test(store) || !department || !storeName) issue = 'Completa el departamento, nombre y los códigos numéricos.'
    else if (seen.has(key)) issue = 'SKU y sucursal duplicados en el archivo.'
    else if (upc && !isValidUpc(upc)) issue = 'El UPC debe tener 12 dígitos y un dígito verificador válido.'
    if (!issue) seen.add(key)
    rows.push({
      line: index + 2, sku, department, store, storeName,
      description: description || undefined, upc: upc || undefined,
      planogram: planogram || undefined, supplier: supplier || undefined, issue: issue || undefined,
    })
  }
  if (!rows.length) throw new Error('La hoja no contiene registros para validar.')
  return rows
}
