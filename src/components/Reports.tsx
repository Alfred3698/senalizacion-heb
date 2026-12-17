import { useEffect, useRef, useState } from 'react'
import { Printer, Tag, Info } from 'lucide-react'
import { activeItems, type CancelReason, type Role, type State } from '../inventory/model'
import { DataTable, formatDate, StatusBadge } from './Tables'

export function Reports({ state, role, view, onCancel }: { state: State; role: Role; view: 'movements' | 'history'; onCancel: (id: string, reason: CancelReason) => void }) {
  const [store, setStore] = useState('')
  const [query, setQuery] = useState('')
  const [action, setAction] = useState('')
  const [target, setTarget] = useState('')
  const [reason, setReason] = useState<CancelReason>('Entrada en recibo STAR')
  const dialog = useRef<HTMLDialogElement>(null)
  const targetRow = state.movements.find(event => event.id === target)?.row
  useEffect(() => { if (target) dialog.current?.showModal() }, [target])
  const active = activeItems(state.movements)
  const stores = [...new Map(state.movements.map(({ row }) => [row.store, row.storeName])).entries()].sort()
  const filtered = state.movements.filter(event => (!store || event.row.store === store) && (!query.trim() || event.row.sku.includes(query.trim())) && (!action || event.action === action)).reverse()
  return <section className="panel">
    <header className="panel-head"><div><h2>{view === 'history' ? 'Histórico por sucursal y artículo' : 'Registro de altas y bajas'}</h2><p>{filtered.length} movimientos encontrados · {active.size} artículos activos por sucursal</p></div></header>
    <div className="filters">
      <label>Sucursal<select value={store} onChange={event => setStore(event.target.value)}><option value="">Todas las sucursales</option>{stores.map(([id, name]) => <option key={id} value={id}>{id} · {name}</option>)}</select></label>
      <label>Artículo<input value={query} placeholder="Buscar SKU" onChange={event => setQuery(event.target.value)} /></label>
      <label>Movimiento<select value={action} onChange={event => setAction(event.target.value)}><option value="">Todos</option><option>Alta</option><option>Baja</option></select></label>
    </div>
    <DataTable key={store + '|' + query + '|' + action} items={filtered} identify={item => item.id} empty="No hay movimientos para estos filtros." columns={[
      { label: 'Artículo', cell: item => <><strong>{item.row.sku}</strong>{item.row.description && <small>{item.row.description}</small>}</> },
      { label: 'Sucursal', cell: item => <><strong>{item.row.store}</strong><small>{item.row.storeName}</small></> },
      { label: 'Movimiento', cell: item => <StatusBadge status={item.action} /> },
      { label: 'Fecha', cell: item => formatDate(item.date) },
      { label: 'Motivo', cell: item => item.reason },
      ...(view === 'history' ? [{ label: 'Archivo', cell: (item: State['movements'][number]) => state.batches.find(batch => batch.id === item.batch)?.name ?? '—' }] : []),
      ...(view === 'movements' && role === 'Etiquetas' ? [{ label: 'Acción', cell: (item: State['movements'][number]) => [...active.values()].some(event => event.id === item.id) ? <button className="btn secondary" onClick={() => setTarget(item.id)}>Registrar baja</button> : '—' }] : []),
    ]} />
    {targetRow && <dialog ref={dialog} aria-labelledby="cancel-title" onClose={() => setTarget('')}><form onSubmit={event => { event.preventDefault(); dialog.current?.close(); onCancel(target, reason) }}>
      <div><h2 id="cancel-title">Registrar baja</h2><p>SKU {targetRow.sku} en {targetRow.storeName}. La etiqueta dejará de estar activa.</p></div>
      <label>Motivo de la baja<select value={reason} onChange={event => setReason(event.target.value as CancelReason)}><option>Entrada en recibo STAR</option><option>Cut-in comercial</option></select></label>
      <div className="actions"><button type="button" className="btn secondary" onClick={() => dialog.current?.close()}>Cancelar</button>
        <button className="btn primary">Confirmar baja</button></div>
    </form></dialog>}
  </section>
}

const leftPatterns = ['0001101','0011001','0010011','0111101','0100011','0110001','0101111','0111011','0110111','0001011']
function Barcode({ upc }: { upc: string }) {
  const digits = [...upc].map(Number)
  const bars = '101' + digits.slice(0, 6).map(n => leftPatterns[n]).join('') + '01010' + digits.slice(6).map(n => leftPatterns[n].replace(/[01]/g, bit => bit === '0' ? '1' : '0')).join('') + '101'
  return <svg viewBox="0 0 113 24" preserveAspectRatio="none" className="barcode" role="img" aria-label={'UPC ' + upc}>{[...bars].map((bit, index) => bit === '1' && <rect key={index} x={index + 9} y={0} width={1} height={24} />)}</svg>
}

export function Labels({ state }: { state: State }) {
  const active = [...activeItems(state.movements).values()]
  const [store, setStore] = useState('')
  const [batchId, setBatchId] = useState('')
  const [page, setPage] = useState(0)
  const stores = [...new Map(active.map(item => [item.row.store, item.row.storeName])).entries()]
  const labels = active.filter(item => (!store || item.row.store === store) && (!batchId || item.batch === batchId))
  return <section className="panel">
    <header className="panel-head"><div><h2>Lote de etiquetas TAG</h2><p>{labels.length} etiquetas activas · Formato 32 por hoja</p></div><button className="btn primary" disabled={!labels.length} onClick={() => window.print()}><Printer size={17} />Imprimir etiquetas</button></header>
    <div className="filters">
      <label>Sucursal<select value={store} onChange={event => { setStore(event.target.value); setPage(0) }}><option value="">Todas las sucursales</option>{stores.map(([id, name]) => <option key={id} value={id}>{id} · {name}</option>)}</select></label>
      <label>Carga<select value={batchId} onChange={event => { setBatchId(event.target.value); setPage(0) }}><option value="">Todos los lotes</option>{state.batches.filter(batch => batch.status === 'Publicado').map(batch => <option key={batch.id} value={batch.id}>{batch.name}</option>)}</select></label>
    </div>
    <p className="notice"><Info size={17} />La impresión usa los datos del Excel. Las etiquetas sin UPC se muestran sin código de barras.</p>
    {!labels.length && <div className="empty"><Tag size={24} /><p>No hay etiquetas activas para esta selección.</p></div>}
    <div className="labels-grid">{labels.map(({ id, row }, index) => <article key={id} className={'label-ticket' + (Math.floor(index / 32) === page ? '' : ' hidden-preview')}>
      <strong>No Disponible Temporalmente</strong><span>{row.description ?? `Artículo ${row.sku}`}</span>
      <small>{row.planogram && `${row.planogram} · `}Fecha de impresión {formatDate(new Date().toISOString())}</small>
      {row.upc && <><Barcode upc={row.upc} /><small>{row.upc}</small></>}
    </article>)}</div>
    {labels.length > 32 && <div className="pagination no-print">
      <span>Hoja {page + 1} de {Math.ceil(labels.length / 32)}</span>
      <button className="btn secondary" disabled={page === 0} onClick={() => setPage(page - 1)}>Anterior</button>
      <button className="btn secondary" disabled={(page + 1) * 32 >= labels.length} onClick={() => setPage(page + 1)}>Siguiente</button>
    </div>}
  </section>
}
