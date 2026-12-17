import { useState } from 'react'
import { ArrowRight, Braces, Database, FileSpreadsheet, HardDrive, Info, Monitor, PanelsTopLeft, type LucideIcon } from 'lucide-react'

function Node({ icon: Icon, name, role, items }: { icon: LucideIcon; name: string; role: string; items: string[] }) {
  return <div className="arch-node"><Icon size={24} /><strong>{name}</strong><span>{role}</span><ul>{items.map(item => <li key={item}>{item}</li>)}</ul></div>
}
function Link({ label }: { label: string }) {
  return <div className="arch-link"><small>{label}</small><ArrowRight size={22} aria-hidden="true" /></div>
}

export function Architecture() {
  const [view, setView] = useState<'objetivo' | 'actual'>('objetivo')
  return <>
    <div className="arch-switch" role="group" aria-label="Versión de la arquitectura">
      <button aria-pressed={view === 'objetivo'} onClick={() => setView('objetivo')}>Objetivo</button>
      <button aria-pressed={view === 'actual'} onClick={() => setView('actual')}>Actual</button>
    </div>
    {view === 'objetivo' ? <>
      <div className="arch arch-target" role="group" aria-label="El navegador entra por IIS, que publica el frontend y aloja la API. La API consulta SQL Server.">
        <Node icon={Monitor} name="Navegador" role="Equipo del usuario" items={['BDM', 'Integridad', 'Etiquetas']} />
        <Link label="HTTPS" />
        <div className="arch-host">
          <div className="arch-host-head"><strong>IIS</strong><span>Servidor web en Windows Server</span></div>
          <div className="arch-host-body">
            <Node icon={PanelsTopLeft} name="Frontend" role="React y TypeScript" items={['Archivos estáticos', 'Pantallas por perfil']} />
            <Link label="JSON" />
            <Node icon={Braces} name="ASP.NET Core Web API" role="Backend en C#" items={['Identidad y permisos', 'Reglas y transiciones']} />
          </div>
        </div>
        <Link label="SQL" />
        <Node icon={Database} name="SQL Server" role="Base de datos" items={['Cargas y registros', 'Altas y bajas']} />
      </div>
      <p className="notice"><Info size={17} />Propuesta para producción. El backend, la base de datos y la publicación en IIS están pendientes de construir.</p>
      <p className="docs-text">IIS envuelve al frontend y a la API porque es el servidor que publica ambos. El navegador descarga el frontend, y desde ahí las pantallas llaman a la API. Solo la API se comunica con SQL Server.</p>
    </> : <>
      <div className="arch arch-current" role="group" aria-label="Nginx entrega el frontend al navegador, que lee el Excel y guarda los datos localmente.">
        <Node icon={PanelsTopLeft} name="Nginx en Docker" role="Servidor web, puerto 3000" items={['Archivos estáticos']} />
        <Link label="HTTP" />
        <div className="arch-host">
          <div className="arch-host-head"><strong>Navegador</strong><span>Todo el proceso ocurre aquí</span></div>
          <div className="arch-host-body">
            <Node icon={FileSpreadsheet} name="Frontend" role="React y TypeScript" items={['Lectura del Excel', 'Reglas y transiciones']} />
            <Link label="Guarda" />
            <Node icon={HardDrive} name="localStorage" role="Datos del navegador" items={['Cargas y registros', 'Altas y bajas']} />
          </div>
        </div>
      </div>
      <p className="docs-text">Es la demostración que estás usando. Los datos no se comparten entre equipos ni navegadores, y el perfil se elige desde el selector.</p>
    </>}
  </>
}
