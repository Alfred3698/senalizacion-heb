import { test } from 'node:test'
import assert from 'node:assert/strict'
import type { State } from '../src/inventory/model.ts'
import { load, save } from '../src/inventory/storage.ts'

const date = '2026-12-01T12:00:00Z'
const validRows = [{ line: 2, sku: '000123', department: '380', store: '2936', storeName: 'Saltillo' }]
function draft(): State {
  return { batches: [{ id: 'draft', name: 'prueba.xlsx', rows: validRows, status: 'Nuevo', createdAt: date, creator: 'BDM' }], movements: [] }
}
test('arranca sin cargas y conserva las guardadas al reabrir', () => {
  const values = new Map<string, string>()
  const storage = { getItem: (key: string) => values.get(key) ?? null, setItem: (key: string, value: string) => { values.set(key, value) } }
  assert.deepEqual(load(storage), { batches: [], movements: [] })
  assert.equal(save(draft(), storage), true)
  assert.deepEqual(load(storage), JSON.parse(JSON.stringify(draft())))
})

test('al leer datos previos descarta cargas sembradas y conserva cargas reales sin datos inventados', () => {
  const previous = draft()
  previous.batches.push({ ...previous.batches[0], id: 'demo-1' })
  previous.batches[0].rows = [{ ...validRows[0], upc: '036000291452', description: 'Valor inventado', issue: 'Catálogo demo: ejemplo' }]
  previous.movements.push({ id: 'demo-alta', batch: 'demo-1', row: validRows[0], action: 'Alta', date, reason: 'Lote TAG' })
  const state = load({ getItem: key => key === 'pse-inventory-v1' ? JSON.stringify(previous) : null })
  assert.deepEqual(state.batches.map(batch => batch.id), ['draft'])
  assert.deepEqual(state.movements, [])
  assert.equal(state.batches[0].rows[0].description, undefined)
  assert.equal(state.batches[0].rows[0].upc, undefined)
  assert.equal(state.batches[0].rows[0].issue, undefined)
})
