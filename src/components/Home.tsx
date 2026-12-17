import type { Batch, Status } from '../inventory/model'

const statuses: { value: Status; label: string; hint: string }[] = [
  { value: 'Nuevo', label: 'Borradores', hint: 'Por enviar' },
  { value: 'En revisión', label: 'En revisión', hint: 'Con Integridad' },
  { value: 'Aprobado', label: 'Aprobadas', hint: 'Listas para TAG' },
  { value: 'Publicado', label: 'Publicadas', hint: 'Con lote TAG' },
  { value: 'Rechazado', label: 'Rechazadas', hint: 'Por corregir' },
]

export function StatusFilter({ batches, value, onChange, compact = false }: { batches: Batch[]; value: string; onChange: (value: string) => void; compact?: boolean }) {
  const options = compact ? statuses.filter(item => item.value !== 'Nuevo') : statuses
  return <div className={'status-filter' + (compact ? ' compact' : '')} role="group" aria-label="Filtrar cargas por estatus">
    {compact && <button type="button" aria-pressed={!value} onClick={() => onChange('')}><span>Todas</span></button>}
    {options.map(item => <button key={item.value} type="button" aria-pressed={value === item.value} onClick={() => onChange(!compact && value === item.value ? '' : item.value)}>
      <span>{item.label}</span><strong>{batches.filter(batch => batch.status === item.value).length}</strong>{!compact && <small>{item.hint}</small>}
    </button>)}
  </div>
}

const dayMs = 86_400_000
const format = (date: Date, options: Intl.DateTimeFormatOptions) => new Intl.DateTimeFormat('es-MX', { ...options, timeZone: 'UTC' }).format(date)

// La semana de operación empieza el miércoles, con la fecha de Monterrey.
function operationWeek() {
  const date = new Intl.DateTimeFormat('en-CA', { timeZone: 'America/Monterrey', year: 'numeric', month: '2-digit', day: '2-digit' }).format(new Date())
  const today = new Date(date + 'T12:00:00Z')
  const index = (today.getUTCDay() + 4) % 7
  return { index, days: Array.from({ length: 7 }, (_, day) => new Date(today.getTime() + (day - index) * dayMs)) }
}

const phases = [
  { name: 'Captura', detail: 'Miércoles a lunes · BDM', className: 'phase-capture', from: 0, to: 5 },
  { name: 'Sanity Check', detail: 'Martes, antes de las 20:00', className: 'phase-review', from: 6, to: 6 },
  { name: 'Señalización', detail: 'Miércoles, en tienda', className: 'phase-store', from: 0, to: 0 },
  { name: 'Lote TAG', detail: 'Martes por la noche', className: 'phase-tag', from: 6, to: 6 },
]

export function WeekCycle() {
  const { index, days } = operationWeek()
  return <section className="week" aria-labelledby="week-title">
    <h2 id="week-title">Semana de operación</h2>
    <div className="week-grid">
      {days.map((day, position) => <div key={position} className={'week-day' + (position === index ? ' today' : '')} aria-current={position === index ? 'date' : undefined}>
        <span>{format(day, { weekday: 'short' })}</span><strong>{format(day, { day: 'numeric' })}</strong>
      </div>)}
      {phases.map(phase => <div key={phase.name} className={'phase ' + phase.className + (index >= phase.from && index <= phase.to ? ' phase-now' : '')}>
        <strong>{phase.name}</strong><span>{phase.detail}</span>
      </div>)}
    </div>
  </section>
}
