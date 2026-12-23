import type { Movement, State } from './model.ts'

const zone = 'America/Monterrey'
const dayFormat = new Intl.DateTimeFormat('sv-SE', { timeZone: zone, dateStyle: 'short' })
const timeFormat = new Intl.DateTimeFormat('es-MX', { timeZone: zone, hourCycle: 'h23', hour: '2-digit', minute: '2-digit' })

export type HistoryFilters = { query: string; store: string; from: string; to: string; action: Movement['action'] | '' }
export const initialFilters: HistoryFilters = { query: '', store: '', from: '', to: '', action: '' }

const normalize = (value: string) => value.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '')

export function historyEntries(state: State) {
  const files = new Map(state.batches.map(batch => [batch.id, batch.name]))
  return state.movements.map(event => {
    const { sku, description, upc, store, storeName } = event.row
    const file = files.get(event.batch) ?? ''
    const timestamp = Date.parse(event.date)
    const dated = Number.isFinite(timestamp)
    return {
      event, file, timestamp,
      day: dated ? dayFormat.format(timestamp) : '',
      time: dated ? timeFormat.format(timestamp) : '',
      search: normalize([sku, description, upc, store, storeName, file].join(' ')),
    }
  })
}
export type HistoryEntry = ReturnType<typeof historyEntries>[number]

export function filterHistory(entries: HistoryEntry[], filters: HistoryFilters, newestFirst: boolean) {
  const { query, store, from, to, action } = filters
  const terms = normalize(query.trim()).split(/\s+/)
  const results = entries.filter(({ event, day, search }) =>
    (!store || event.row.store === store) &&
    (!from || day >= from) && (!to || (day && day <= to)) &&
    terms.every(term => search.includes(term))
  )
  const altas = results.filter(entry => entry.event.action === 'Alta').length
  const rows = results.filter(entry => !action || entry.event.action === action)
  // A igual hora, el último movimiento recibido aparece primero. Las fechas ausentes van al final.
  if (newestFirst) rows.reverse()
  rows.sort((a, b) => {
    if (!a.day || !b.day) return Number(!a.day) - Number(!b.day)
    return newestFirst ? b.timestamp - a.timestamp : a.timestamp - b.timestamp
  })
  return { rows, total: results.length, altas, bajas: results.length - altas }
}

export async function exportHistory(entries: HistoryEntry[]) {
  const { utils, writeFile } = await import('xlsx')
  const sheet = utils.aoa_to_sheet([
    ['Fecha (Monterrey)', 'Hora', 'SKU', 'Descripción', 'Sucursal', 'Nombre de sucursal', 'Movimiento', 'Motivo', 'Archivo', 'Fila de origen'],
    ...entries.map(({ event, day, time, file }) => [
      day, time, event.row.sku, event.row.description ?? '', event.row.store, event.row.storeName,
      event.action, event.reason, file, event.row.line,
    ]),
  ])
  sheet['!cols'] = [22, 10, 20, 36, 14, 34, 18, 28, 36, 16].map(wch => ({ wch }))
  sheet['!autofilter'] = { ref: sheet['!ref']! }
  const book = utils.book_new()
  utils.book_append_sheet(book, sheet, 'Movimientos')
  writeFile(book, 'Historico-PSE.xlsx')
}
