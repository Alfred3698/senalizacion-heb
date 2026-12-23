import { useEffect, useRef, useState } from 'react'
import { ArrowLeft, Send, Check, X, Info, Tag, Trash2, CircleCheck, CircleAlert } from 'lucide-react'
import { formatDate, RowsTable, StatusBadge } from './Tables'
import type { Batch, BatchAction, Role, Status } from '../inventory/model'

type Confirmation = 'submitValid' | 'discard'

function ConfirmDraft({ mode, batch, valid, onCancel, onConfirm }: {
  mode: Confirmation; batch: Batch; valid: number; onCancel: () => void; onConfirm: () => void
}) {
  const dialog = useRef<HTMLDialogElement>(null)
  const discard = mode === 'discard'
  const excluded = batch.rows.length - valid
  useEffect(() => { dialog.current?.showModal() }, [])

  return <dialog className="draft-dialog" ref={dialog} aria-labelledby="draft-question" aria-describedby="draft-note" onClose={onCancel}>
    <h2 id="draft-question">{discard ? '¿Descartar el borrador?' : '¿Enviar solo las filas válidas?'}</h2>
    <p className="draft-filename">{batch.name}</p>
    {!discard && <dl>
      <div><dt><CircleCheck size={18} />Para Sanity Check</dt><dd>{valid} {valid === 1 ? 'fila válida' : 'filas válidas'}</dd></div>
      <div><dt><CircleAlert size={18} />Fuera del envío</dt><dd>{excluded} {excluded === 1 ? 'fila con error' : 'filas con error'}</dd></div>
    </dl>}
    <p id="draft-note">{discard
      ? 'Se eliminará el borrador completo sin enviar ninguna fila. Podrás subir otro archivo. Esta acción no se puede deshacer.'
      : 'Las filas con error se quitarán de esta carga. El Excel original se conservará sin cambios.'}</p>
    <div className="actions">
      <button className="btn secondary" onClick={() => dialog.current?.close()}>Cancelar</button>
      <button className="btn primary" onClick={() => { dialog.current?.close(); onConfirm() }}>
        {discard ? <><Trash2 size={17} />Descartar y cargar otro</> : <><Send size={17} />Enviar {valid} {valid === 1 ? 'fila válida' : 'filas válidas'}</>}
      </button>
    </div>
  </dialog>
}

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

export function BatchDetail({ batch, role, legacy, heading: Heading, onBack, onAction, onDiscard }: { batch: Batch; role: Role; legacy: boolean; heading: 'h1' | 'h2'; onBack: () => void; onAction: (action: BatchAction, comments?: string) => void; onDiscard: () => void }) {
  const [comments, setComments] = useState('')
  const [confirmation, setConfirmation] = useState<Confirmation | null>(null)
  const [errorsOnly, setErrorsOnly] = useState(() => batch.rows.some(row => row.issue))
  const title = useRef<HTMLHeadingElement>(null)
  const errors = batch.rows.filter(row => row.issue)
  const valid = batch.rows.length - errors.length
  const manualChecks = []
  if (batch.rows.some(row => !row.storeStatus)) manualChecks.push('el estatus en tienda')
  if (batch.rows.some(row => !row.planogram)) manualChecks.push('el planograma')
  useEffect(() => { title.current?.focus() }, [batch.status])
  const records = <>
    <div className="inner-head">
      <h3>Registros</h3>
      {errors.length > 0 && <label><input type="checkbox" checked={errorsOnly} onChange={event => setErrorsOnly(event.target.checked)} />Solo errores</label>}
    </div>
    <RowsTable key={String(errorsOnly)} rows={errorsOnly && errors.length ? errors : batch.rows} />
  </>

  return <div className="detail">
    <button className="btn text-btn back" onClick={onBack}><ArrowLeft size={17} />Volver a las cargas</button>
    <section className="panel">
      <header className="detail-head">
        <div><Heading ref={title} tabIndex={-1}>{batch.name}</Heading>
          <p>{batch.rows.length} {batch.rows.length === 1 ? 'registro' : 'registros'}
            {errors.length > 0 && <strong className="invalid-count"> · {errors.length} {errors.length === 1 ? 'inválido' : 'inválidos'}</strong>}
            {Boolean(batch.excludedCount) && <> · {batch.excludedCount} {batch.excludedCount === 1 ? 'fila excluida' : 'filas excluidas'} por errores de validación</>}
          </p>
        </div>
        <StatusBadge status={batch.status} />
      </header>
      {!errors.length && <Progress status={batch.status} />}
      <dl className="metadata">
        <div><dt>Creado por</dt><dd>{batch.creator}</dd></div>
        <div><dt>Fecha de carga</dt><dd>{formatDate(batch.createdAt)}</dd></div>
        <div><dt>Aprobador</dt><dd>{batch.approver ?? 'Sin asignar'}</dd></div>
      </dl>
      {legacy && <p className="notice"><Info size={17} />Carga anterior guardada en este navegador. Para procesarla en el servidor, vuelve a subir el Excel original.</p>}
      {batch.comments && <p className="notice"><Info size={17} /><span><strong>Comentario de Integridad.</strong> {batch.comments}</span></p>}
      {!legacy && errors.length > 0 && <p className="notice error" role="alert"><Info size={17} />{valid
        ? 'Puedes enviar solo las filas válidas a Sanity Check o descartar el borrador y subir un archivo corregido.'
        : 'Todas las filas tienen errores. Descarta el borrador y sube un archivo corregido.'}</p>}
      {!errors.length && manualChecks.length > 0 && (batch.status === 'Nuevo' || batch.status === 'En revisión') &&
        <p className="notice"><Info size={17} />El Excel no incluye todos los datos. Confirma {manualChecks.join(' y ')} de cada SKU por sucursal en Sanity Check.</p>}
      {!legacy && batch.status === 'En revisión' && (role === 'Integridad' ? <section className="decision" aria-labelledby="review-title">
        <div><h3 id="review-title">Decisión de Integridad</h3><p id="review-help">El rechazo requiere un comentario.</p></div>
        <label>Comentarios<textarea value={comments} maxLength={500} aria-describedby="review-help" placeholder="Escribe una observación para BDM" onChange={event => setComments(event.target.value)} /></label>
        <div className="actions">
          <button className="btn secondary" disabled={!comments.trim()} onClick={() => onAction('reject', comments)}><X size={17} />Rechazar</button>
          <button className="btn primary" onClick={() => onAction('approve', comments)}><Check size={17} />Aprobar carga</button>
        </div>
      </section> : <p className="notice"><Info size={17} />Integridad de Anaquel aprueba esta carga.</p>)}
      {errors.length > 0 && records}
      {batch.status === 'Nuevo' && role === 'BDM' && <>
        <div className="decision actions">
          <button className="btn secondary" onClick={() => setConfirmation('discard')}><Trash2 size={17} />Descartar borrador</button>
          <button className="btn primary" disabled={legacy || !valid} onClick={() => errors.length ? setConfirmation('submitValid') : onAction('submit')}>
            <Send size={17} />Enviar a Sanity Check
          </button>
        </div>
        {confirmation && <ConfirmDraft mode={confirmation} batch={batch} valid={valid} onCancel={() => setConfirmation(null)}
          onConfirm={() => confirmation === 'discard' ? onDiscard() : onAction('submitValid')} />}
      </>}
      {!legacy && batch.status === 'Aprobado' && role === 'Etiquetas' && <div className="decision actions">
        <p>El lote se procesa el martes por la noche.</p>
        <button className="btn primary" onClick={() => onAction('publish')}><Tag size={17} />Generar lote TAG local</button>
      </div>}
      {!errors.length && records}
    </section>
  </div>
}
