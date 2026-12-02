import { useState } from 'react'
import { ArrowLeft, Send, Check, X, Info } from 'lucide-react'
import { formatDate, RowsTable, StatusBadge } from './Tables'
import type { Batch, Role } from '../inventory/model'

export type BatchAction = 'submit' | 'approve' | 'reject' | 'publish'

export function BatchDetail({ batch, role, onBack, onAction, onDiscard, onSwitchToReview }: { batch: Batch; role: Role; onBack: () => void; onAction: (action: BatchAction, comments?: string) => void; onDiscard: () => void; onSwitchToReview: () => void }) {
  const [comments, setComments] = useState('')
  const [errorsOnly, setErrorsOnly] = useState(false)
  const errors = batch.rows.filter(row => row.issue)
  const pending = batch.status === 'En revisión'
  const draft = batch.status === 'Nuevo'
  return <>
    <button className="btn text-btn back" onClick={onBack}><ArrowLeft size={17} />Volver</button>
    <section className="panel">
      <header className="panel-head"><div><h2>{batch.name}</h2><p>{batch.rows.length} registros · {errors.length} con error</p></div><StatusBadge status={batch.status} /></header>
      <dl className="metadata">
        <div><dt>Creado por</dt><dd>{batch.creator}</dd></div>
        <div><dt>Fecha de carga</dt><dd>{formatDate(batch.createdAt)}</dd></div>
        <div><dt>Aprobador</dt><dd>{batch.approver ?? 'Pendiente de asignación'}</dd></div>
      </dl>
      {batch.comments && <p className="notice"><Info size={17} />{batch.comments}</p>}
      {errors.length > 0 && <p className="notice error"><Info size={17} />Corrige el archivo y vuelve a cargarlo antes de enviarlo.</p>}
      {pending && (
        role === 'Integridad' ? <section className="detail-actions review-actions" aria-labelledby="review-title">
          <div className="review-header">
            <div><h3 id="review-title">Revisión de Integridad</h3><small>El rechazo requiere un comentario.</small></div>
            <div className="review-buttons"><button className="btn secondary" disabled={!comments.trim()} onClick={() => onAction('reject', comments)}>Rechazar</button>
              <button className="btn primary" onClick={() => onAction('approve', comments)}><Check size={17} />Aprobar carga</button></div>
          </div>
          <label>Comentarios<textarea value={comments} maxLength={500} placeholder="Escribe una observación para BDM" onChange={event => setComments(event.target.value)} /></label>
        </section> : <div className="review-hint">
          <p><Info size={17} />Integridad de Anaquel aprueba esta carga.</p>
          <button className="btn secondary" onClick={onSwitchToReview}>Cambiar a Integridad</button>
        </div>
      )}
      <div className="inner-head"><h3>Detalle de registros</h3>{errors.length > 0 && <label><input type="checkbox" checked={errorsOnly} onChange={event => setErrorsOnly(event.target.checked)} /> Solo errores</label>}</div>
      <RowsTable key={String(errorsOnly)} rows={errorsOnly ? errors : batch.rows} />
      {draft && role === 'BDM' && <div className="detail-actions">
        <button className="btn secondary" onClick={onDiscard}><X size={17} />Descartar borrador</button>
        <button className="btn primary" disabled={Boolean(errors.length)} onClick={() => onAction('submit')}><Send size={17} />Enviar a Sanity Check</button>
      </div>}
      {batch.status === 'Aprobado' && role === 'Etiquetas' && <div className="detail-actions">
        <button className="btn primary" onClick={() => onAction('publish')}><Send size={17} />Generar lote TAG local</button>
        <small>El lote se procesa el martes por la noche.</small>
      </div>}
    </section>
  </>
}
