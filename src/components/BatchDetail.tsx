import { useEffect, useRef, useState } from 'react'
import { ArrowLeft, Send, Check, X, Info, Tag, Trash2 } from 'lucide-react'
import { formatDate, RowsTable, StatusBadge } from './Tables'
import type { Batch, Role, Status } from '../inventory/model'

export type BatchAction = 'submit' | 'approve' | 'reject' | 'publish'

const steps = ['Captura', 'Sanity Check', 'Lote TAG']
const stepByStatus: Record<Status, number> = { Nuevo: 0, 'En revisión': 1, Rechazado: 1, Aprobado: 2, Publicado: 3 }

function Progress({ status }: { status: Status }) {
  const current = stepByStatus[status]
  return <ol className="progress" aria-label="Avance de la carga">{steps.map((step, index) => {
    const failed = status === 'Rechazado' && index === current
    const state = failed ? 'failed' : index < current ? 'done' : index === current ? 'current' : 'next'
    const text = { failed: 'Rechazada', done: 'Completado', current: 'En curso', next: 'Pendiente' }[state]
    return <li key={step} className={state} aria-current={index === current ? 'step' : undefined}>
      <i>{failed ? <X size={15} /> : state === 'done' ? <Check size={15} /> : index + 1}</i>
      <span><strong>{step}</strong><small>{text}</small></span>
    </li>
  })}</ol>
}

export function BatchDetail({ batch, role, heading: Heading, onBack, onAction, onDiscard }: { batch: Batch; role: Role; heading: 'h1' | 'h2'; onBack: () => void; onAction: (action: BatchAction, comments?: string) => void; onDiscard: () => void }) {
  const [comments, setComments] = useState('')
  const [errorsOnly, setErrorsOnly] = useState(false)
  const title = useRef<HTMLHeadingElement>(null)
  const errors = batch.rows.filter(row => row.issue)
  useEffect(() => { title.current?.focus() }, [batch.status])

  return <div className="detail">
    <button className="btn text-btn back" onClick={onBack}><ArrowLeft size={17} />Volver a las cargas</button>
    <section className="panel">
      <header className="detail-head">
        <div><Heading ref={title} tabIndex={-1}>{batch.name}</Heading><p>{batch.rows.length} registros{errors.length > 0 && ` · ${errors.length} con error`}</p></div>
        <StatusBadge status={batch.status} />
      </header>
      <Progress status={batch.status} />
      <dl className="metadata">
        <div><dt>Creado por</dt><dd>{batch.creator}</dd></div>
        <div><dt>Fecha de carga</dt><dd>{formatDate(batch.createdAt)}</dd></div>
        <div><dt>Aprobador</dt><dd>{batch.approver ?? 'Sin asignar'}</dd></div>
      </dl>
      {batch.comments && <p className="notice"><Info size={17} /><span><strong>Comentario de Integridad.</strong> {batch.comments}</span></p>}
      {errors.length > 0 && <p className="notice error"><Info size={17} />Corrige el archivo y vuelve a cargarlo antes de enviarlo.</p>}
      {batch.status === 'En revisión' && (role === 'Integridad' ? <section className="decision" aria-labelledby="review-title">
        <div><h3 id="review-title">Decisión de Integridad</h3><p id="review-help">El rechazo requiere un comentario.</p></div>
        <label>Comentarios<textarea value={comments} maxLength={500} aria-describedby="review-help" placeholder="Escribe una observación para BDM" onChange={event => setComments(event.target.value)} /></label>
        <div className="actions">
          <button className="btn secondary" disabled={!comments.trim()} onClick={() => onAction('reject', comments)}><X size={17} />Rechazar</button>
          <button className="btn primary" onClick={() => onAction('approve', comments)}><Check size={17} />Aprobar carga</button>
        </div>
      </section> : <p className="notice"><Info size={17} />Integridad de Anaquel aprueba esta carga.</p>)}
      {batch.status === 'Nuevo' && role === 'BDM' && <div className="decision actions">
        <button className="btn secondary" onClick={onDiscard}><Trash2 size={17} />Descartar borrador</button>
        <button className="btn primary" disabled={Boolean(errors.length)} onClick={() => onAction('submit')}><Send size={17} />Enviar a Sanity Check</button>
      </div>}
      {batch.status === 'Aprobado' && role === 'Etiquetas' && <div className="decision actions">
        <p>El lote se procesa el martes por la noche.</p>
        <button className="btn primary" onClick={() => onAction('publish')}><Tag size={17} />Generar lote TAG local</button>
      </div>}
      <div className="inner-head"><h3>Registros</h3>{errors.length > 0 && <label><input type="checkbox" checked={errorsOnly} onChange={event => setErrorsOnly(event.target.checked)} /> Solo errores</label>}</div>
      <RowsTable key={String(errorsOnly)} rows={errorsOnly ? errors : batch.rows} />
    </section>
  </div>
}
