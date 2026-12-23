import { useEffect, useMemo, useRef, useState, type Ref } from 'react'
import {
  ArrowDown, ArrowUp, ChevronLeft, ChevronRight, Download, FileSpreadsheet, History,
  Search, SearchX, SlidersHorizontal, Store, X,
} from 'lucide-react'
import { activeItems, keyFor, type State } from '../inventory/model'
import { exportHistory, filterHistory, historyEntries, initialFilters, type HistoryEntry, type HistoryFilters } from '../inventory/history'
import { formatDate, StatusBadge } from './Tables'

function EventTime({ entry }: { entry: HistoryEntry }) {
  return entry.day
    ? <time dateTime={entry.event.date}>{formatDate(entry.event.date)} <span>{entry.time}</span></time>
    : <span>Sin fecha</span>
}

function SourceFile({ name }: { name: string }) {
  return name ? <span className="history-file"><FileSpreadsheet size={16} /><span title={name}>{name}</span></span> : <>—</>
}

function ArticleTrail({ selected, entries, active, onClose }: {
  selected: HistoryEntry; entries: HistoryEntry[]; active: boolean; onClose: () => void
}) {
  const dialog = useRef<HTMLDialogElement>(null)
  const { row } = selected.event
  const events = entries.filter(item => keyFor(item.event.row) === keyFor(row)).reverse()
  useEffect(() => { dialog.current?.showModal() }, [])

  return <dialog className="article-trail" aria-labelledby="trail-title" ref={dialog} onClose={onClose}
    onClick={e => { if (e.target === e.currentTarget) dialog.current?.close() }}>
    <div className="trail-body">
      <header>
        <h2 id="trail-title">Historial del artículo</h2>
        <button type="button" className="icon-btn" aria-label="Cerrar historial" onClick={() => dialog.current?.close()}><X size={20} /></button>
      </header>
      <div className="trail-identity">
        <strong>SKU {row.sku}</strong>
        <span className={'badge ' + (active ? 'badge--done' : 'badge--closed')}>{active ? 'Etiqueta activa' : 'Etiqueta inactiva'}</span>
      </div>
      {row.description && <p>{row.description}</p>}
      <dl>
        <div><dt>Sucursal</dt><dd>{row.store} · {row.storeName}</dd></div>
        <div><dt>Departamento</dt><dd>{row.department}</dd></div>
        {row.upc && <div><dt>UPC</dt><dd>{row.upc}</dd></div>}
        {row.planogram && <div><dt>Planograma</dt><dd>{row.planogram}</dd></div>}
        {row.supplier && <div><dt>Proveedor</dt><dd>{row.supplier}</dd></div>}
      </dl>
      <h3>Movimientos en esta sucursal</h3>
      <ol>
        {events.map(entry => <li key={entry.event.id} aria-current={entry === selected ? 'true' : undefined}>
          <div><StatusBadge status={entry.event.action} /><EventTime entry={entry} /></div>
          <strong>{entry.event.reason}</strong>
          <SourceFile name={entry.file} />
          <small>Fila de carga {entry.event.row.line}{entry === selected && ' · Movimiento seleccionado'}</small>
        </li>)}
      </ol>
    </div>
  </dialog>
}

const perPage = 10

export function ArticleHistory({ state, heading, title, description }: {
  state: State; heading: Ref<HTMLHeadingElement>; title: string; description: string
}) {
  const summary = useRef<HTMLDivElement>(null)
  const [filters, setFilters] = useState(initialFilters)
  const [expanded, setExpanded] = useState(false)
  const [newestFirst, setNewestFirst] = useState(true)
  const [page, setPage] = useState(0)
  const [selectedId, setSelectedId] = useState('')
  const [exporting, setExporting] = useState(false)
  const [error, setError] = useState('')
  const entries = useMemo(() => historyEntries(state), [state])
  const stores = useMemo(() => [...new Map(state.movements.map(({ row }) => [row.store, row.storeName]))]
    .sort(([a], [b]) => a.localeCompare(b, 'es', { numeric: true })), [state.movements])
  const { rows, total, altas, bajas } = useMemo(() => filterHistory(entries, filters, newestFirst), [entries, filters, newestFirst])
  const selected = entries.find(item => item.event.id === selectedId)
  const pages = Math.ceil(rows.length / perPage)
  const current = Math.max(0, Math.min(page, pages - 1))
  const start = current * perPage
  const hasFilters = Object.values(filters).some(Boolean)
  const extraCount = [filters.store, filters.from, filters.to].filter(Boolean).length
  const invalidDates = Boolean(filters.from && filters.to && filters.from > filters.to)
  const tabs = [
    { value: '', label: 'Todos', count: total },
    { value: 'Alta', label: 'Altas', count: altas },
    { value: 'Baja', label: 'Bajas', count: bajas },
  ] as const

  function update(change: Partial<HistoryFilters>) {
    setFilters(previous => ({ ...previous, ...change }))
    setPage(0)
    setError('')
  }

  function changePage(next: number) {
    setPage(next)
    summary.current?.focus({ preventScroll: true })
    summary.current?.scrollIntoView({ block: 'start' })
  }

  async function download() {
    setExporting(true)
    setError('')
    try { await exportHistory(rows) }
    catch { setError('No se pudo descargar el archivo. Intenta de nuevo.') }
    finally { setExporting(false) }
  }

  return <section className="article-history" aria-labelledby="history-title">
    <header className="history-title">
      <div>
        <h1 ref={heading} id="history-title" tabIndex={-1}>{title}</h1>
        <p>{description}</p>
      </div>
      <button className="btn primary" aria-label={exporting ? 'Preparando Excel' : 'Exportar Excel'} title="Exportar todos los resultados a Excel" disabled={!rows.length || exporting} onClick={() => void download()}>
        <Download size={18} /><span>{exporting ? 'Preparando…' : 'Exportar Excel'}</span>
      </button>
    </header>
    {error && <p className="notice error" role="alert">{error}</p>}
    <div className="history-panel panel">
      <div className="history-tabs" role="group" aria-label="Movimiento">
        {tabs.map(tab => <button key={tab.label} aria-pressed={filters.action === tab.value} onClick={() => update({ action: tab.value })}>
          {tab.label} <span>{tab.count}</span>
        </button>)}
      </div>
      <div className="history-tools">
        <label className="search">
          <Search size={18} /><span className="sr-only">Buscar por SKU, descripción, UPC, sucursal o archivo</span>
          <input type="search" placeholder="SKU o artículo" title="Busca por SKU, descripción, UPC, sucursal o archivo" value={filters.query} onChange={e => update({ query: e.target.value })} />
        </label>
        <button className="history-toggle icon-btn" aria-expanded={expanded} aria-controls="history-filters" aria-label={'Filtros adicionales' + (extraCount ? ' activos ' + extraCount : '')} onClick={() => setExpanded(!expanded)}>
          <SlidersHorizontal size={18} />{extraCount > 0 && <b>{extraCount}</b>}
        </button>
        <div id="history-filters" className={expanded ? 'expanded' : ''}>
          <label className="store-filter">
            <Store size={16} /><span className="sr-only">Sucursal</span>
            <select value={filters.store} onChange={e => update({ store: e.target.value })}>
              <option value="">Todas las sucursales</option>
              {stores.map(([code, name]) => <option key={code} value={code}>{code} · {name}</option>)}
            </select>
          </label>
          <label>Desde<input type="date" max={filters.to} value={filters.from} onChange={e => update({ from: e.target.value })} /></label>
          <label>Hasta<input type="date" min={filters.from} value={filters.to} onChange={e => update({ to: e.target.value })} /></label>
        </div>
      </div>
      <div ref={summary} className="history-summary" tabIndex={-1}>
        <span role="status">{rows.length} {rows.length === 1 ? 'movimiento' : 'movimientos'}</span>
        {hasFilters && <button onClick={() => update(initialFilters)}><X size={14} />Limpiar filtros</button>}
        <button className="history-sort" onClick={() => { setNewestFirst(!newestFirst); setPage(0) }}>
          {newestFirst ? <ArrowDown size={15} /> : <ArrowUp size={15} />}
          {newestFirst ? 'Más recientes' : 'Más antiguos'}
        </button>
      </div>
      {!rows.length ? <div className="empty history-empty">
        {entries.length ? <SearchX size={30} /> : <History size={30} />}
        <h2>{invalidDates ? 'Revisa las fechas' : entries.length ? 'Sin coincidencias' : 'Aún no hay movimientos'}</h2>
        <p>{invalidDates ? 'La fecha inicial debe ser anterior o igual a la final.' : entries.length ? 'Prueba con otro SKU o cambia los filtros.' : 'Las altas aparecerán al publicar el primer lote TAG.'}</p>
      </div> : <>
        <table role="table" aria-label="Histórico de movimientos">
          <thead role="rowgroup"><tr role="row">
            <th role="columnheader" scope="col">Artículo</th><th role="columnheader" scope="col">Sucursal</th><th role="columnheader" scope="col">Movimiento</th>
            <th role="columnheader" scope="col" aria-sort={newestFirst ? 'descending' : 'ascending'}>Fecha y hora</th>
            <th role="columnheader" scope="col">Motivo</th><th role="columnheader" scope="col">Archivo de carga</th><th role="columnheader" scope="col"><span className="sr-only">Detalle</span></th>
          </tr></thead>
          <tbody role="rowgroup">
            {rows.slice(start, start + perPage).map(entry => {
              const { event, file } = entry
              const { row } = event
              return <tr role="row" key={event.id} onClick={e => {
                const button = e.currentTarget.querySelector('button')
                if (window.getSelection()?.toString() && !button?.contains(e.target as Node)) return
                button?.focus({ preventScroll: true })
                setSelectedId(event.id)
              }}>
                <td role="cell" className="history-sku"><strong>{row.sku}</strong>{row.description && <small>{row.description}</small>}</td>
                <td role="cell" className="history-store">{row.storeName} <small>Suc. {row.store}</small></td>
                <td role="cell" className="history-action"><StatusBadge status={event.action} /></td>
                <td role="cell" className="history-date"><EventTime entry={entry} /></td>
                <td role="cell" className="history-reason">{event.reason}</td>
                <td role="cell" className="history-source"><SourceFile name={file} /></td>
                <td role="cell" className="history-open">
                  <button aria-label={`Ver historial del SKU ${row.sku} en sucursal ${row.store}, ${event.action}`}>
                    <ChevronRight size={18} />
                  </button>
                </td>
              </tr>
            })}
          </tbody>
        </table>
        {pages > 1 && <div className="history-pager">
          <span>{start + 1}–{Math.min(start + perPage, rows.length)} de {rows.length}</span>
          <button className="icon-btn" aria-label="Página anterior" disabled={!current} onClick={() => changePage(current - 1)}><ChevronLeft size={17} /></button>
          <span>Página {current + 1} de {pages}</span>
          <button className="icon-btn" aria-label="Página siguiente" disabled={current + 1 >= pages} onClick={() => changePage(current + 1)}><ChevronRight size={17} /></button>
        </div>}
      </>}
    </div>
    {selected && <ArticleTrail selected={selected} entries={entries} active={activeItems(state.movements).has(keyFor(selected.event.row))} onClose={() => setSelectedId('')} />}
  </section>
}
