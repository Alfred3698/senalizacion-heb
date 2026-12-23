import { useRef, useState } from 'react'
import { UploadCloud, FileSpreadsheet, Download, ArrowRight, X, Check, Info } from 'lucide-react'
import { downloadTemplate } from '../inventory/excel'
import type { Role } from '../inventory/model'

export function Upload({ role, onSave }: { role: Role; onSave: (file: File) => Promise<void> }) {
  const input = useRef<HTMLInputElement>(null)
  const [selected, setSelected] = useState<File | null>(null)
  const [dragging, setDragging] = useState(false)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const enabled = role === 'BDM'
  async function process() {
    if (!selected || !enabled || busy) return
    setBusy(true)
    setError('')
    try {
      await onSave(selected)
    } catch (failure) {
      setError((failure as Error).message)
    } finally { setBusy(false) }
  }
  function select(file?: File) {
    if (!enabled || busy || !file) return
    setSelected(file)
    setError('')
  }
  return <div className="upload-layout">
    <section className="panel upload-panel">
      <h2 className="sr-only">Adjuntar archivo</h2>
      {!enabled && <div className="notice"><Info size={17} />Cambia al perfil BDM para cargar un archivo.</div>}
      <input ref={input} id="excel" type="file" accept=".xlsx" hidden disabled={!enabled || busy} onChange={event => { select(event.target.files?.[0]); event.target.value = '' }} />
      <div className={'dropzone' + (dragging ? ' drop-active' : '')} onDragOver={event => { event.preventDefault(); if (enabled && !busy) setDragging(true) }} onDragLeave={() => setDragging(false)} onDrop={event => { event.preventDefault(); setDragging(false); select(event.dataTransfer.files[0]) }}>
        <span className="upload-icon">{selected ? <FileSpreadsheet size={28} /> : <UploadCloud size={28} />}</span>
        <strong>{selected?.name ?? <><span className="drop-title-desktop">Arrastra tu archivo Excel aquí</span><span className="drop-title-mobile">Adjunta tu archivo Excel</span></>}</strong>
        <small>{selected ? Math.max(1, Math.round(selected.size / 1024)) + ' KB' : 'Formato .xlsx · Máximo 2 MB'}</small>
        <button className={selected ? 'btn secondary' : 'btn primary'} disabled={!enabled || busy} onClick={() => input.current?.click()}>{selected ? 'Cambiar archivo' : 'Seleccionar archivo'}</button>
        {selected && <button className="icon-btn remove" aria-label="Quitar archivo" disabled={busy} onClick={() => { setSelected(null); setError('') }}><X size={18} /></button>}
      </div>
      {error && <p className="error" role="alert">{error}</p>}
      <div className="upload-actions">
        <button className="btn primary" disabled={!selected || !enabled || busy} onClick={() => void process()}>{busy ? 'Validando…' : 'Validar archivo'}<ArrowRight size={16} /></button>
      </div>
      {busy && <p className="subtle" role="status">Validando el archivo en el servidor…</p>}
    </section>
    <aside className="panel guide">
      <h2>Antes de cargar</h2>
      <p>Se revisan el estatus y el planograma de cada SKU por sucursal. Confirma en Sanity Check los datos que falten en el catálogo y el Excel.</p>
      <ul>
        <li><Check size={17} />Artículo de línea con estatus Activo o No compra</li>
        <li><Check size={17} />Con planograma asignado</li>
        <li><Check size={17} />Cuatro semanas o más sin inventario</li>
        <li><Check size={17} />Una fila por artículo y sucursal</li>
      </ul>
      <div className="guide-files">
        <button className="btn secondary" onClick={() => void downloadTemplate().catch(() => setError('No se pudo descargar la plantilla. Intenta de nuevo.'))}><Download size={17} />Descargar plantilla</button>
        <a className="btn text-btn" href="/Ejemplo-SKU.xlsx" download><FileSpreadsheet size={17} />Ejemplo con errores</a>
      </div>
    </aside>
  </div>
}
