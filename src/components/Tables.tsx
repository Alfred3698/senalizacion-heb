import { useState, type ReactNode } from 'react'
import { ChevronLeft, ChevronRight, FileSpreadsheet, ArrowUpRight } from 'lucide-react'
import type { Batch, Row, Status } from '../inventory/model'

export const formatDate = (value: string) => new Intl.DateTimeFormat('es-MX', { dateStyle: 'medium', timeZone: 'America/Monterrey' }).format(new Date(value))

export function StatusBadge({ status }: { status: Status | 'Válido' | 'Con error' | 'Alta' | 'Baja' }) {
  const tone = ['Aprobado', 'Publicado', 'Válido', 'Alta'].includes(status) ? 'green' : ['Rechazado', 'Con error', 'Baja'].includes(status) ? 'red' : status === 'En revisión' ? 'amber' : 'neutral'
  return <span className={'badge ' + tone}><i />{status}</span>
}

export function DataTable<T>({ items, columns, identify, empty }: { items: T[]; columns: { label: string; cell: (item: T) => ReactNode; hideOnMobile?: boolean }[]; identify: (item: T) => string | number; empty: ReactNode }) {
  const [page, setPage] = useState(0)
  const perPage = 8
  const current = Math.min(page, Math.max(0, Math.ceil(items.length / perPage) - 1))
  const start = current * perPage
  if (!items.length) return <div className="empty">{empty}</div>
  return <>
    <div className="scroll-table" tabIndex={0} aria-label="Tabla desplazable">
      <table role="table">
        <thead role="rowgroup"><tr role="row">{columns.map(column =>
          <th scope="col" role="columnheader" key={column.label} className={column.hideOnMobile ? 'desktop-column' : undefined}>{column.label}</th>
        )}</tr></thead>
        <tbody role="rowgroup">{items.slice(start, start + perPage).map(item => <tr role="row" key={identify(item)}>
          {columns.map(column => <td role="cell" key={column.label} className={column.hideOnMobile ? 'desktop-column' : undefined}>
            <span className="mobile-cell-label" aria-hidden="true">{column.label}</span>
            <div className="cell-value">{column.cell(item)}</div>
          </td>)}
        </tr>)}</tbody>
      </table>
    </div>
    {items.length > perPage && <div className="pagination">
      <span>{start + 1}–{Math.min(start + perPage, items.length)} de {items.length}</span>
      <button className="icon-btn" aria-label="Página anterior" onClick={() => setPage(current - 1)} disabled={current === 0}><ChevronLeft size={17} /></button>
      <button className="icon-btn" aria-label="Página siguiente" onClick={() => setPage(current + 1)} disabled={start + perPage >= items.length}><ChevronRight size={17} /></button>
    </div>}
  </>
}

export function BatchTable({ batches, empty, onSelect }: { batches: Batch[]; empty: ReactNode; onSelect: (batch: Batch) => void }) {
  return <DataTable items={batches} identify={batch => batch.id} empty={empty} columns={[
    { label: 'Archivo', cell: batch => <button className="file-row" onClick={() => onSelect(batch)}><FileSpreadsheet size={18} /><span>{batch.name}</span></button> },
    { label: 'Fecha de carga', cell: batch => formatDate(batch.createdAt) },
    { label: 'Registros', cell: batch => batch.rows.length },
    { label: 'Estatus', cell: batch => <StatusBadge status={batch.status} /> },
    { label: 'Detalle', hideOnMobile: true, cell: batch => <button className="icon-btn" aria-label={'Ver ' + batch.name} onClick={() => onSelect(batch)}><ArrowUpRight size={17} /></button> },
  ]} />
}

export function RowsTable({ rows }: { rows: Row[] }) {
  return <DataTable items={rows} identify={row => row.line} empty="No hay filas para mostrar." columns={[
    { label: 'Fila', cell: row => row.line },
    { label: 'Estatus', cell: row => <><StatusBadge status={row.issue ? 'Con error' : 'Válido'} />{row.issue && <small className="row-error">{row.issue}</small>}</> },
    { label: 'Artículo', cell: row => <><strong>{row.sku}</strong>{row.description && <small>{row.description}</small>}</> },
    { label: 'Sucursal', cell: row => <><strong>{row.store}</strong><small>{row.storeName}</small></> },
    { label: 'Departamento', cell: row => row.department },
    { label: 'Proveedor', cell: row => row.supplier ?? "—" },
  ]} />
}
