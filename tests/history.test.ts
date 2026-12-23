import { test } from 'node:test'
import assert from 'node:assert/strict'
import { historyEntries, filterHistory, initialFilters } from '../src/inventory/history.ts'
import type { State } from '../src/inventory/model.ts'

const row = {
  line: 2, sku: '0001', department: 'Abarrotes', store: '01', storeName: 'San Nicolás',
  description: 'Café molido', upc: '012345678905',
}
const state: State = {
  batches: [{ id: 'b', name: 'Lote.xlsx', createdAt: '2026-12-20', creator: 'BDM', status: 'Publicado', rows: [row] }],
  movements: [
    { id: 'a', action: 'Alta', batch: 'b', row, date: '2026-12-22T05:59:00Z', reason: 'Lote TAG' },
    { id: 'b', action: 'Alta', batch: 'b', row: { ...row, store: '02', storeName: 'Centro' }, date: '2026-12-22T06:00:00Z', reason: 'Lote TAG' },
    { id: 'c', action: 'Baja', batch: 'b', row, date: '2026-12-22T06:00:00Z', reason: 'STAR · Estatus 5' },
    { id: 'd', action: 'Baja', batch: 'b', row: { ...row, store: '02', storeName: 'Centro' }, date: '', reason: 'STAR · Estatus 5' },
  ],
}
const entries = historyEntries(state)

test('el histórico combina búsqueda sin acentos, sucursal y tipo sin perder los totales', () => {
  const result = filterHistory(entries, {
    ...initialFilters, query: '  CAFE  0001 nicolas 012345 lote.XLSX ', store: '01', action: 'Baja',
  }, true)
  assert.deepEqual(result, { rows: [entries[2]], total: 2, altas: 1, bajas: 1 })
  assert.equal(filterHistory(entries, { ...initialFilters, query: 'centro', store: '01' }, true).total, 0)
})

test('las fechas incluyen el día completo de Monterrey y omiten movimientos sin fecha', () => {
  const day = '2026-12-22'
  assert.equal(entries[0].time, '23:59')
  assert.equal(entries[1].time, '00:00')
  assert.deepEqual(filterHistory(entries, { ...initialFilters, from: day, to: day }, true).rows, [entries[2], entries[1]])
  assert.equal(filterHistory(entries, { ...initialFilters, to: day }, true).total, 3)
  assert.equal(filterHistory(entries, { ...initialFilters, from: day, to: '2026-12-21' }, true).total, 0)
})

test('el orden conserva al final las bajas sin fecha y no cambia la secuencia de origen', () => {
  const ids = (newest: boolean) => filterHistory(entries, initialFilters, newest).rows.map(item => item.event.id)
  assert.deepEqual(ids(true), ['c', 'b', 'a', 'd'])
  assert.deepEqual(ids(false), ['a', 'b', 'c', 'd'])
  assert.deepEqual(entries.map(item => item.event.id), ['a', 'b', 'c', 'd'])
})
