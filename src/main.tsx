import { useEffect, useRef, useState } from 'react'
import { createRoot } from 'react-dom/client'
import { ArrowRight, Bell, BookOpen, CalendarDays, ClipboardCheck, FileSpreadsheet, History, House, ListChecks, LogOut, Menu, Search, Tag, Info, ArrowUpRight, X } from 'lucide-react'
import { BatchDetail, type BatchAction } from './components/BatchDetail'
import { BatchTable } from './components/Tables'
import { Upload } from './components/Upload'
import { Labels, Reports } from './components/Reports'
import { cancel, transition, type Batch, type CancelReason, type Day, type Role, type Row, type State } from './inventory/model'
import { load, save } from './inventory/storage'
import { Login } from './auth/Login'
import { endSession, restoreSession, roles } from './auth/session'
import { Documentation } from './docs/Documentation'
import './style.css'
import './docs/docs.css'

const sections = [
  { id: 'home', icon: House, label: 'Inicio', title: 'Artículos sin inventario', description: 'Gestiona la señalización de artículos temporalmente no disponibles.' },
  { id: 'upload', icon: FileSpreadsheet, label: 'Carga de artículos', title: 'Carga de artículos sin inventario', description: 'Adjunta un archivo Excel, valida los registros y envíalos a revisión.' },
  { id: 'review', icon: ClipboardCheck, label: 'Sanity Check', title: 'Sanity Check', description: 'Revisa y autoriza las cargas para señalización en tienda.' },
  { id: 'labels', icon: Tag, label: 'Etiquetas TAG', title: 'Etiquetas TAG', description: 'Consulta las etiquetas activas y prepara la impresión del lote.' },
  { id: 'movements', icon: ListChecks, label: 'Altas y bajas', title: 'Altas y bajas', description: 'Consulta los cambios de estado y registra cancelaciones por sucursal.' },
  { id: 'history', icon: History, label: 'Histórico', title: 'Histórico de artículos', description: 'Consulta la trazabilidad de artículos temporalmente no disponibles.' },
  { id: 'docs', icon: BookOpen, label: 'Documentación', title: 'Documentación', description: 'Conoce el proceso, la arquitectura y las reglas del sistema.' },
] as const

type Page = typeof sections[number]['id']
const pagesByRole: Record<Role, readonly Page[]> = {
  BDM: ['home', 'upload', 'history', 'docs'],
  Integridad: ['home', 'review', 'movements', 'history', 'docs'],
  Etiquetas: ['review', 'labels', 'movements', 'history', 'docs'],
}
const entryPageByRole: Record<Role, Page> = { BDM: 'upload', Integridad: 'review', Etiquetas: 'review' }
const canAccessPage = (role: Role, page: Page) => pagesByRole[role].includes(page)
const dayByRole: Record<Role, Day> = { BDM: 'captura', Integridad: 'martes', Etiquetas: 'noche' }
const outcomes = { submit: 'Carga enviada a Sanity Check.', approve: 'Carga aprobada para el lote TAG.', reject: 'Carga rechazada. El comentario queda disponible para BDM.', publish: 'Lote TAG generado localmente. Consulta las etiquetas y las altas.' }

function fingerprint(rows: Row[]) {
  return JSON.stringify(rows.map(({ sku, store, department, storeName, description, upc, planogram, supplier, issue }) =>
    JSON.stringify([sku, store, department, storeName, description, upc, planogram, supplier, issue])).sort())
}

function App() {
  const [username, setUsername] = useState(() => restoreSession())
  if (!username) return <Login onAuthenticated={setUsername} />
  return <Workspace username={username} onSignOut={() => { endSession(); setUsername(null) }} />
}

function Workspace({ username, onSignOut }: { username: string; onSignOut: () => void }) {
  const [role, setRole] = useState<Role>('BDM')
  const [state, setState] = useState(() => load())
  const heading = useRef<HTMLHeadingElement>(null)
  const moveFocus = useRef(true)
  const [menuOpen, setMenuOpen] = useState(false)
  const menuToggle = useRef<HTMLButtonElement>(null)
  const [page, setPage] = useState<Page>('upload')
  const [detail, setDetail] = useState<string>()
  const [query, setQuery] = useState('')
  const [notice, setNotice] = useState('')
  const [error, setError] = useState('')
  const [reviewStatus, setReviewStatus] = useState('En revisión')
  const visibleSections = sections.filter(section => canAccessPage(role, section.id))
  const pending = state.batches.filter(batch => batch.status === 'En revisión').length
  const current = sections.find(item => item.id === page)!
  const batch = state.batches.find(item => item.id === detail)
  const shown = state.batches.filter(item => (page !== 'review' || (item.status !== 'Nuevo' && (!reviewStatus || item.status === reviewStatus))) && item.name.toLocaleLowerCase().includes(query.trim().toLocaleLowerCase()))

  useEffect(() => {
    if (moveFocus.current) heading.current?.focus()
    moveFocus.current = false
  }, [page, detail])

  function navigate(next: Page, nextRole: Role = role) {
    if (!canAccessPage(nextRole, next)) next = entryPageByRole[nextRole]
    moveFocus.current = page !== next || Boolean(detail)
    if (menuOpen && !moveFocus.current) heading.current?.focus()
    setMenuOpen(false)
    setPage(next); setDetail(undefined); setQuery(''); setError(''); setNotice('')
  }
  function changeRole(next: Role) {
    setRole(next)
    setReviewStatus(next === 'Etiquetas' ? 'Aprobado' : 'En revisión')
    navigate(entryPageByRole[next], next)
  }

  function select(item: Batch) {
    moveFocus.current = detail !== item.id
    setDetail(item.id); setError(''); setNotice('')
  }
  function commit(next: State, message: string) {
    setState(next)
    setError('')
    setNotice(save(next) ? message : message + ' El navegador no pudo guardar los cambios para la próxima sesión.')
  }
  function addDraft(name: string, rows: Row[]) {
    const fileContent = fingerprint(rows)
    const existing = state.batches.find(item => ['Nuevo', 'En revisión', 'Aprobado'].includes(item.status) && fingerprint(item.rows) === fileContent)
    if (existing) { select(existing); setNotice('Esta carga ya existe. Se abrió su registro.'); return }
    const id = Array.from(crypto.getRandomValues(new Uint8Array(16)), byte => byte.toString(16).padStart(2, '0')).join('')
    const created: Batch = { id, name, rows, status: 'Nuevo', createdAt: new Date().toISOString(), creator: username }
    moveFocus.current = true
    setDetail(created.id)
    commit({ ...state, batches: [created, ...state.batches] }, 'Archivo validado. Revisa los registros antes de enviarlo.')
  }
  function act(action: BatchAction, comments?: string) {
    if (!batch) return
    try { commit(transition(state, batch.id, action, role, dayByRole[role], new Date().toISOString(), comments, username), outcomes[action]) }
    catch (failure) { setError((failure as Error).message) }
  }
  function cancelMovement(id: string, reason: CancelReason) {
    try { commit(cancel(state, id, reason, role, new Date().toISOString()), 'Baja registrada. El movimiento queda registrado en el historial.') }
    catch (failure) { setError((failure as Error).message) }
  }

  return <div className="workspace">
    <a className="skip" href="#content">Saltar al contenido</a>
    <aside className="sidebar" onKeyDown={event => {
      if (event.key === 'Escape' && menuOpen) {
        setMenuOpen(false)
        menuToggle.current?.focus()
      }
    }}>
      <div className="sidebar-header">
        <div className="brand"><img src="/pse.png" alt="" /><div><strong>Señalización</strong><span>Operación en tienda</span></div></div>
        <button ref={menuToggle} className="mobile-nav-toggle" type="button" aria-expanded={menuOpen} aria-controls="workspace-nav" onClick={() => setMenuOpen(open => !open)}>
          {menuOpen ? <X size={19} /> : <Menu size={19} />}Menú
        </button>
      </div>
      <nav id="workspace-nav" className={menuOpen ? 'nav-open' : undefined} aria-label="Navegación principal">
        {visibleSections.map(({ id, icon: Icon, label }) => <button key={id} onClick={() => navigate(id)} aria-current={page === id ? 'page' : undefined} className={page === id ? 'nav-active' : ''}><Icon size={19} /><span>{label}</span>{id === 'review' && pending > 0 && <b>{pending}</b>}</button>)}
      </nav>
    </aside>
    <div className="work-area">
      <header className="topbar">
        <div className="breadcrumb"><span>Operación</span><span>/</span><strong>{current.label}</strong></div>
        <div className="top-controls">
          {canAccessPage(role, 'review') && <button className="icon-btn bell" aria-label={pending + ' cargas pendientes de revisión'} onClick={() => { setReviewStatus('En revisión'); navigate('review') }}><Bell size={20} />{pending > 0 && <i />}</button>}
          <div className="account-chip">
            <span className="avatar" aria-hidden="true">{username.slice(0, 2).toUpperCase()}</span>
            <div><strong>{username}</strong>
              <label className="sr-only" htmlFor="workspace-role">Perfil</label>
              <select id="workspace-role" value={role} onChange={event => changeRole(event.target.value as Role)}>{roles.map(item => <option key={item}>{item}</option>)}</select>
            </div>
          </div>
          <button className="icon-btn sign-out" onClick={onSignOut} aria-label="Cerrar sesión" title="Cerrar sesión"><LogOut size={18} /></button>
        </div>
      </header>
      <main id="content">
        <header className="page-head"><h1 ref={heading} tabIndex={-1}>{batch ? 'Detalle de carga' : current.title}</h1><p>{batch ? 'Consulta los registros y el avance de la revisión.' : current.description}</p></header>
        {error && <p className="notice error" role="alert"><Info size={18} />{error}</p>}
        {notice && <p className="notice success" role="status"><Info size={18} />{notice}</p>}
        {batch ? <BatchDetail key={batch.id} batch={batch} role={role} onBack={() => { moveFocus.current = true; setDetail(undefined); setError(''); setNotice('') }} onAction={act} onDiscard={() => { moveFocus.current = true; setDetail(undefined); commit({ ...state, batches: state.batches.filter(item => item.id !== batch.id) }, 'Borrador descartado.') }} /> : <>
          {page === 'upload' && <Upload role={role} onSave={addDraft} />}
          {page === 'home' && <>
            <div className="home-flow panel">
              <header className="panel-head"><div><h2>Ciclo de señalización</h2><p>Del archivo del BDM a la etiqueta en anaquel.</p></div><CalendarDays size={22} /></header>
              <div className="workflow">
                {canAccessPage(role, 'upload') && <button onClick={() => navigate('upload')}><strong>Miércoles a lunes</strong><span>Captura BDM <ArrowRight size={16} /></span></button>}
                {canAccessPage(role, 'review') && <button onClick={() => navigate('review')}><strong>Martes</strong><span>Revisión de Integridad <ArrowRight size={16} /></span></button>}
                {canAccessPage(role, 'labels') && <button onClick={() => navigate('labels')}><strong>Martes por la noche</strong><span>Generación TAG <ArrowRight size={16} /></span></button>}
                {canAccessPage(role, 'movements') && <button onClick={() => navigate('movements')}><strong>Miércoles</strong><span>Señalización en tienda <ArrowRight size={16} /></span></button>}
              </div>
            </div>
            <details className="panel store-guide"><summary>Reglas de operación en tienda</summary><ul><li>La flexibilización de al menos 30 % del POG de una categoría se considera cut-in.</li><li>Integridad coloca la etiqueta y cubre el espacio con artículos adyacentes o afines, hasta 40 % en el eje Z.</li><li>Tras la baja, la jefatura coloca el producto y retira la etiqueta.</li></ul></details>
          </>}
          {(page === 'upload' || page === 'home' || page === 'review') && <section className="panel batches">
            <header className="panel-head"><div><h2>{page === 'review' ? 'Cola de revisión' : 'Cargas recientes'}</h2><p>{page === 'review' ? pending + ' cargas pendientes de autorización' : 'Consulta el estado y el detalle de tus archivos.'}</p></div>{page === 'home' && canAccessPage(role, 'upload') && <button className="btn secondary" onClick={() => navigate('upload')}>Nueva carga <ArrowUpRight size={16} /></button>}</header>
            {page === 'review' && pending > 0 && role !== 'Integridad' && <div className="review-hint">
              <p><Info size={17} />Integridad de Anaquel aprueba las cargas pendientes.</p>
            </div>}
            <div className="filters"><label className="search"><Search size={17} /><span className="sr-only">Buscar archivo</span><input value={query} placeholder="Buscar archivo" onChange={event => setQuery(event.target.value)} /></label>
              {page === 'review' && <label className="sr-inline"><span className="sr-only">Estatus de carga</span><select value={reviewStatus} onChange={event => setReviewStatus(event.target.value)}><option value="">Todos los estatus</option><option>En revisión</option><option>Aprobado</option><option>Rechazado</option><option>Publicado</option></select></label>}
            </div>
            <BatchTable key={page + query + reviewStatus} batches={shown} onSelect={select} />
          </section>}
          {page === 'docs' && <Documentation />}
          {page === 'labels' && <Labels state={state} />}
          {(page === 'movements' || page === 'history') && <Reports key={page} state={state} role={role} view={page} onCancel={cancelMovement} />}
        </>}
        <footer>Proceso de Señalización Eficiente <span>·</span> Datos guardados en este navegador · Piloto documentado en Saltillo</footer>
      </main>
    </div>
  </div>
}
createRoot(document.getElementById('root')!).render(<App />)
