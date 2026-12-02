import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFile } from 'node:fs/promises'
import { activeItems, cancel, transition, validateRows, type State } from '../src/inventory/model.ts'
import { readExcel } from '../src/inventory/excel.ts'

import { load, save } from '../src/inventory/storage.ts'

const exampleName = 'CargaSku-2026-02-10.xlsx'
const headers = ['Articulo', 'Departamento', 'Sucursal', 'Nombre']
const date = '2026-12-01T12:00:00Z'
const validRows = validateRows([headers, ['000123', '380', '2936', 'Saltillo'], ['000123', '380', '2940', 'Otra tienda']])
function draft(): State {
  return { batches: [{ id: 'draft', name: 'prueba.xlsx', rows: validRows, status: 'Nuevo', createdAt: date, creator: 'BDM' }], movements: [] }
}
test('importa los 44 registros del Excel real y mantiene los pares SKU-sucursal', async () => {
  const data = await readFile(new URL('./fixtures/' + exampleName, import.meta.url))
  const rows = await readExcel(new File([data], exampleName))
  assert.equal(rows.length, 44)
  assert.equal(rows.filter(row => row.issue).length, 0)
  assert.equal(new Set(rows.map(row => row.store)).size, 44)
  assert.equal(rows[0].sku, '969482')
  assert.equal(rows[0].upc, undefined)
  assert.equal(rows[0].planogram, undefined)
})
test('detecta columnas faltantes, filas inválidas y duplicados sin excepciones de catálogo', () => {
  assert.throws(() => validateRows([['Artículo', 'Sucursal']]), /Faltan columnas/)
  const rows = validateRows([headers, ['1', '380', '2', 'Tienda'], ['1', '380', '2', 'Tienda'], ['A', '380', '2', 'Tienda'], ['999999', '380', '2', 'Tienda']])
  assert.equal(rows.filter(row => row.issue).length, 2)
  assert.match(rows[1].issue!, /duplicados/)
  assert.equal(rows[3].issue, undefined)
  assert.equal(validRows[0].sku, '000123')
})
test('importa datos de etiqueta suministrados y verifica el UPC', () => {
  const rows = validateRows([
    [...headers, 'Descripción', 'UPC', 'Planograma', 'Proveedor'],
    ['1', '380', '2', 'Tienda', 'Producto', '036000291452', 'A-18', 'Proveedor'],
    ['2', '380', '2', 'Tienda', 'Otro producto', '036000291453'],
  ])
  assert.equal(rows[0].description, 'Producto')
  assert.equal(rows[0].upc, '036000291452')
  assert.equal(rows[0].planogram, 'A-18')
  assert.equal(rows[0].supplier, 'Proveedor')
  assert.match(rows[1].issue!, /dígito verificador/)
})
test('rechaza extensiones y archivos inválidos', async () => {
  await assert.rejects(readExcel(new File(['texto'], 'carga.csv')), /extensión/)
  await assert.rejects(readExcel(new File(['texto'], 'carga.xlsx')), /No se pudo leer/)
})
test('restringe aprobaciones por rol y ventana y requiere comentario para rechazar', () => {
  assert.throws(() => transition(draft(), 'draft', 'submit', 'BDM', 'martes', date), /ventana/)
  const submitted = transition(draft(), 'draft', 'submit', 'BDM', 'captura', date)
  assert.throws(() => transition(submitted, 'draft', 'approve', 'BDM', 'martes', date), /permiso/)
  assert.throws(() => transition(submitted, 'draft', 'reject', 'Integridad', 'martes', date), /comentario/)
  const rejected = transition(submitted, 'draft', 'reject', 'Integridad', 'martes', date, 'Revisar POG')
  assert.equal(rejected.batches[0].comments, 'Revisar POG')
  assert.equal(rejected.batches[0].status, 'Rechazado')
})
test('publica y cancela de forma idempotente por SKU y sucursal', () => {
  const submitted = transition(draft(), 'draft', 'submit', 'BDM', 'captura', date)
  assert.equal(transition(submitted, 'draft', 'submit', 'BDM', 'captura', date), submitted)
  const approved = transition(submitted, 'draft', 'approve', 'Integridad', 'martes', date)
  const published = transition(approved, 'draft', 'publish', 'Etiquetas', 'noche', date)
  assert.equal(transition(published, 'draft', 'publish', 'Etiquetas', 'noche', date), published)
  assert.equal(published.movements.length, 2)
  const id = published.movements[0].id
  const cancelled = cancel(published, id, 'Entrada en recibo STAR', 'Etiquetas', date)
  assert.equal(activeItems(cancelled.movements).size, 1)
  assert.equal(cancel(cancelled, id, 'Entrada en recibo STAR', 'Etiquetas', date), cancelled)
  assert.equal(cancelled.movements.at(-1)?.reason, 'Entrada en recibo STAR')
})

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
