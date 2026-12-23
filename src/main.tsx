import { useEffect, useRef, useState } from 'react'
import { createRoot } from 'react-dom/client'
import { ClipboardCheck, FileSpreadsheet, History, House, Info, ListChecks, LogOut, Plus, Search, Tag } from 'lucide-react'
import { BatchDetail } from './components/BatchDetail'
import { StatusFilter, WeekCycle } from './components/Home'
import { BatchTable, formatDate, StatusBadge } from './components/Tables'
import { Upload } from './components/Upload'
import { ArticleHistory } from './components/ArticleHistory'
import { Labels, Reports } from './components/Reports'
import type { Batch, BatchAction, Role, State, Status } from './inventory/model'
import { getInventory, uploadBatch, applyAction, discardDraft } from './inventory/api'
import { load, save, watchInventory } from './inventory/storage'
import { Login } from './auth/Login'
import { endSession, restoreSession, roles } from './auth/session'
import { AppLockup } from './components/AppLockup'
import './tokens.css'
import './style.css'
import './components/history.css'

const sections = [
  { id: 'home', icon: House, label: 'Inicio', short: 'Inicio', title: 'Artículos sin inventario', description: 'Gestiona la señalización de artículos temporalmente no disponibles.' },
  { id: 'upload', icon: FileSpreadsheet, label: 'Carga de artículos', short: 'Carga', title: 'Carga de artículos sin inventario', description: 'Adjunta un archivo Excel, valida los registros y envíalos a revisión.' },
  { id: 'review', icon: ClipboardCheck, label: 'Sanity Check', short: 'Sanity', title: 'Sanity Check', description: 'Revisa y autoriza las cargas para señalización en tienda.' },
  { id: 'labels', icon: Tag, label: 'Etiquetas TAG', short: 'TAG', title: 'Etiquetas TAG', description: 'Consulta las etiquetas activas y prepara la impresión del lote.' },
  { id: 'movements', icon: ListChecks, label: 'Altas y bajas', short: 'Altas/bajas', title: 'Altas y bajas', description: 'Consulta las altas del lote TAG y las bajas por sucursal. Las bajas se reflejan cuando STAR cambia el estatus del artículo a 5 en la base de Etiquetas.' },
  { id: 'history', icon: History, label: 'Histórico', short: 'Histórico', title: 'Histórico de artículos', description: 'Consulta las altas y bajas de cada artículo por sucursal.' },
] as const

type Page = typeof sections[number]['id']
const pagesByRole: Record<Role, readonly Page[]> = {
  BDM: ['home', 'upload', 'history'],
  Integridad: ['home', 'review', 'movements', 'history'],
  Etiquetas: ['review', 'labels', 'movements', 'history'],
}
const entryPageByRole: Record<Role, Page> = { BDM: 'upload', Integridad: 'review', Etiquetas: 'review' }
// Estatus que espera una acción de cada perfil en su pantalla de entrada.
const taskByRole: Record<Role, Status> = { BDM: 'Nuevo', Integridad: 'En revisión', Etiquetas: 'Aprobado' }
const canAccessPage = (role: Role, page: Page) => pagesByRole[role].includes(page)
const outcomes = { submit: 'Carga enviada a Sanity Check.', approve: 'Carga aprobada para el lote TAG.', reject: 'Carga rechazada. El comentario queda disponible para BDM.', publish: 'Lote TAG generado localmente. Consulta las etiquetas y las altas.' }

function App() {
  const [username, setUsername] = useState(() => restoreSession())
  if (!username) return <Login onAuthenticated={setUsername} />
  return <Workspace username={username} onSignOut={() => { endSession(); setUsername(null) }} />
}

function Workspace({ username, onSignOut }: { username: string; onSignOut: () => void }) {
  const [role, setRole] = useState<Role>('BDM')
  const [legacy, setLegacy] = useState(() => load())
  const [remote, setRemote] = useState<State>({ batches: [], movements: [] })
  const [saving, setSaving] = useState(false)
  const [connectionError, setConnectionError] = useState('')
  const revision = useRef(0)
  useEffect(() => watchInventory(setLegacy), [])
  const state: State = {
    batches: [...remote.batches, ...legacy.batches],
    movements: [...legacy.movements, ...remote.movements],
  }
  const heading = useRef<HTMLHeadingElement>(null)
  const moveFocus = useRef(true)
  const [page, setPage] = useState<Page>('upload')
  const [detail, setDetail] = useState<string>()
  const [query, setQuery] = useState('')
  const [notice, setNotice] = useState('')
  const [error, setError] = useState('')
  const [homeStatus, setHomeStatus] = useState('')
  const [reviewStatus, setReviewStatus] = useState('En revisión')
  const visibleSections = sections.filter(section => canAccessPage(role, section.id))
  const tasks = state.batches.filter(item => item.status === taskByRole[role]).length
  const current = sections.find(item => item.id === page)!
  const batch = state.batches.find(item => item.id === detail)
  const status = page === 'review' ? reviewStatus : page === 'home' ? homeStatus : ''
  const shown = state.batches.filter(item => (page !== 'review' || item.status !== 'Nuevo') && (!status || item.status === status) && item.name.toLocaleLowerCase().includes(query.trim().toLocaleLowerCase()))

  useEffect(() => {
    if (moveFocus.current && !detail) heading.current?.focus()
    moveFocus.current = false
  }, [page, detail])

  function navigate(next: Page, nextRole: Role = role) {
    if (!canAccessPage(nextRole, next)) next = entryPageByRole[nextRole]
    moveFocus.current = page !== next || Boolean(detail)
    setPage(next); setDetail(undefined); setQuery(''); setHomeStatus(''); setError(''); setNotice('')
  }
  function changeRole(next: Role) {
    setRole(next)
    setReviewStatus(next === 'Etiquetas' ? 'Aprobado' : 'En revisión')
    navigate(entryPageByRole[next], next)
  }

  function select(item: Batch) {
    setDetail(item.id); setError(''); setNotice('')
  }
  useEffect(() => {
    if (saving) return
    let active = true
    async function refresh() {
      const version = ++revision.current
      try {
        const result = await getInventory(role)
        if (!active || version !== revision.current) return
        setRemote(result.state)
        setConnectionError('')
      } catch (failure) {
        if (active && version === revision.current) setConnectionError((failure as Error).message)
      }
    }
    void refresh()
    window.addEventListener('focus', refresh)
    return () => { active = false; window.removeEventListener('focus', refresh) }
  }, [role, saving])

  async function addDraft(file: File) {
    setSaving(true)
    setError('')
    setNotice('')
    try {
      const result = await uploadBatch(file, role)
      setRemote(result.state)
      setDetail(result.id)
      const draft = result.state.batches.find(item => item.id === result.id)
      if (!draft?.rows.some(row => row.issue)) {
        setNotice(result.existing ? 'Esta carga ya existe. Se abrió su registro.' : 'Archivo validado. Revisa los registros antes de enviarlo.')
      }
    } finally { setSaving(false) }
  }

  async function act(action: BatchAction | 'discard', comments?: string) {
    if (!batch || saving) return
    setSaving(true)
    setNotice('')
    setError('')
    try {
      if (action === 'discard') {
        if (role !== 'BDM' || batch.status !== 'Nuevo') return
        if (legacy.batches.includes(batch)) {
          const next = { ...legacy, batches: legacy.batches.filter(item => item.id !== batch.id) }
          if (!save(next)) throw new Error('No se pudo descartar el borrador local.')
          setLegacy(next)
        } else {
          setRemote((await discardDraft(batch.id, role)).state)
        }
        navigate('upload')
        setNotice('Borrador descartado. Ya puedes cargar otro archivo.')
      } else {
        const result = await applyAction(batch.id, action, role, comments)
        setRemote(result.state)
        setNotice(outcomes[action === 'submitValid' ? 'submit' : action])
      }
    } catch (failure) {
      setError((failure as Error).message)
      document.getElementById('content')?.scrollIntoView()
    } finally { setSaving(false) }
  }

  function closeDetail() {
    moveFocus.current = true
    setDetail(undefined); setError(''); setNotice('')
  }

  const messages = <>
    {error && <p className="notice error" role="alert"><Info size={18} />{error}</p>}
    {notice && <p className="notice success" role="status"><Info size={18} />{notice}</p>}
  </>
  const search = <label className="search"><Search size={17} /><span className="sr-only">Buscar archivo</span><input type="search" value={query} placeholder="Buscar archivo" onChange={event => setQuery(event.target.value)} /></label>
  const empty = <><FileSpreadsheet size={24} /><p>{query || status ? 'No hay cargas que coincidan con el filtro.' : 'Aún no hay cargas. Las nuevas aparecerán aquí.'}</p></>
  const detailView = batch && <BatchDetail key={batch.id} batch={batch} role={role} legacy={legacy.batches.includes(batch)}
    heading={page === 'review' ? 'h2' : 'h1'} onBack={closeDetail} onAction={act} onDiscard={() => void act('discard')} />

  return <div className="workspace" aria-busy={saving}>
    <a className="skip" href="#content">Saltar al contenido</a>
    <header className="masthead" inert={saving}>
      <div className="masthead-inner">
        <AppLockup />
        <nav aria-label="Navegación principal">
          {visibleSections.map(({ id, icon: Icon, label, short }) => <button key={id} onClick={() => navigate(id)} aria-current={page === id ? 'page' : undefined}>
            <Icon size={20} /><span className="nav-full">{label}</span><span className="nav-short" aria-hidden="true">{short}</span>
            {id === entryPageByRole[role] && tasks > 0 && <b><span className="sr-only">Pendientes: </span>{tasks}</b>}
          </button>)}
        </nav>
        <div className="account">
          <label htmlFor="workspace-role">Perfil</label>
          <select id="workspace-role" value={role} onChange={event => changeRole(event.target.value as Role)}>{roles.map(item => <option key={item}>{item}</option>)}</select>
          <span className="account-user">{username}</span>
          <button className="icon-btn" onClick={onSignOut} aria-label="Cerrar sesión" title="Cerrar sesión"><LogOut size={18} /></button>
        </div>
      </div>
    </header>
    <main id="content" inert={saving}>
      {connectionError && <p className="notice error" role="alert">{connectionError} <button className="btn text-btn" onClick={() => window.location.reload()}>Reintentar</button></p>}
      {batch && page !== 'review' ? <>{messages}{detailView}</> : <>
        {page === 'history' ? <ArticleHistory state={state} heading={heading} title={current.title} description={current.description} /> : <header className="page-head">
          <div><span className="eyebrow">Señalización en tienda</span><h1 ref={heading} tabIndex={-1}>{current.title}</h1><p>{current.description}</p></div>
          {page === 'home' && canAccessPage(role, 'upload') && <button className="btn primary" onClick={() => navigate('upload')}><Plus size={18} />Nueva carga</button>}
        </header>}
        {messages}
        {page === 'home' && <>
          <WeekCycle />
          <StatusFilter batches={state.batches} value={homeStatus} onChange={setHomeStatus} />
        </>}
        {page === 'upload' && <Upload role={role} onSave={addDraft} />}
        {(page === 'home' || page === 'upload') && <section className="panel">
          <header className="panel-head"><h2>Cargas recientes</h2>{search}</header>
          <BatchTable key={page + query + status} batches={shown} empty={empty} onSelect={select} />
        </section>}
        {page === 'home' && <details className="store-guide"><summary>Reglas de operación en tienda</summary><ul><li>La flexibilización de al menos 30 % del POG de una categoría se considera cut-in.</li><li>Integridad coloca la etiqueta y cubre el espacio con artículos adyacentes o afines, hasta 40 % en el eje Z.</li><li>Tras la baja, la jefatura coloca el producto y retira la etiqueta.</li></ul></details>}
        {page === 'review' && <>
          <StatusFilter compact batches={state.batches} value={reviewStatus} onChange={setReviewStatus} />
          <div className={'review' + (batch ? ' review-open' : '')}>
            <section className="queue" aria-label="Cola de revisión">
              {search}
              {shown.length ? <ul>{shown.map(item => <li key={item.id}><button aria-current={item.id === detail || undefined} onClick={() => select(item)}>
                <strong>{item.name}</strong><span>{item.rows.length} {item.rows.length === 1 ? 'registro' : 'registros'} · {formatDate(item.createdAt)}</span><StatusBadge status={item.status} />
              </button></li>)}</ul> : <div className="empty">{empty}</div>}
            </section>
            <div className="review-detail">{detailView || <div className="panel empty"><ClipboardCheck size={24} /><p>{shown.length ? 'Selecciona una carga de la cola para revisarla.' : 'Cuando haya una carga en la cola, su detalle se abrirá aquí.'}</p></div>}</div>
          </div>
        </>}
        {page === 'labels' && <Labels state={state} />}
        {page === 'movements' && <Reports state={state} />}
      </>}
      <footer>Proceso de Señalización Eficiente · Las nuevas cargas se guardan en el servidor</footer>
    </main>
  </div>
}
createRoot(document.getElementById('root')!).render(<App />)
