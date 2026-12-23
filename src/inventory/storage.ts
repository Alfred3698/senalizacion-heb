import { reconcileLabelStatuses, type Batch, type Row, type State } from './model.ts'

const storageKey = 'pse-inventory-v2'
const previousKey = 'pse-inventory-v1'

function readState(value: string | null): State | undefined {
  if (!value) return
  const data = JSON.parse(value) as State | null
  if (data && Array.isArray(data.batches) && Array.isArray(data.movements)) return data
}

function migrate(previous: State): State {
  const accepted = new Set<string>()
  const batches: Batch[] = []
  const clean = (row: Row): Row => ({
    line: row.line, sku: row.sku, department: row.department, store: row.store, storeName: row.storeName,
    issue: row.issue?.startsWith('Catálogo demo:') ? undefined : row.issue,
  })

  for (const batch of previous.batches) {
    if (batch.id.startsWith('demo-')) continue
    accepted.add(batch.id)
    batches.push({
      ...batch,
      creator: 'BDM',
      approver: batch.approver ? 'Integridad' : undefined,
      rows: batch.rows.map(clean),
    })
  }
  const movements = previous.movements
    .filter(event => accepted.has(event.batch))
    .map(event => ({ ...event, row: clean(event.row) }))
  return { batches, movements }
}

export function load(storage?: Pick<Storage, 'getItem'>): State {
  try {
    const source = storage ?? localStorage
    const current = readState(source.getItem(storageKey))
    if (current) return reconcileLabelStatuses(current)
    const previous = readState(source.getItem(previousKey))
    if (previous) return reconcileLabelStatuses(migrate(previous))
  } catch { /* Storage can be unavailable or contain invalid data. */ }
  return { batches: [], movements: [] }
}

// En la demo, una actualización externa del almacenamiento representa una lectura de Etiquetas.
export function watchInventory(onUpdate: (state: State) => void) {
  function refresh(event: StorageEvent) {
    if (event.key !== storageKey || event.storageArea !== localStorage || !event.newValue) return
    onUpdate(load())
  }
  window.addEventListener('storage', refresh)
  return () => window.removeEventListener('storage', refresh)
}

export function save(state: State, storage?: Pick<Storage, 'setItem'>): boolean {
  try {
    const target = storage ?? localStorage
    target.setItem(storageKey, JSON.stringify(state))
    return true
  } catch {
    return false
  }
}
