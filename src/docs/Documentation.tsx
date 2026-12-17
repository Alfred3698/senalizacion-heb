import type { ReactNode } from 'react'
import { ArrowRight } from 'lucide-react'
import { StatusBadge } from '../components/Tables'
import { Architecture } from './Architecture'
import { BubbleMap } from './BubbleMap'

const contents = [
  ['proceso', 'Proceso'], ['arquitectura', 'Arquitectura'], ['mapa', 'Mapa del sistema'], ['perfiles', 'Perfiles'],
  ['archivo', 'Archivo Excel'],
] as const

function Table({ head, rows }: { head: string[]; rows: string[][] }) {
  return <div className="scroll-table"><table role="table">
    <thead role="rowgroup"><tr role="row">{head.map(label => <th key={label} scope="col" role="columnheader">{label}</th>)}</tr></thead>
    <tbody role="rowgroup">{rows.map(row => <tr key={row[0]} role="row">{row.map((cell, index) => <td key={head[index]} role="cell"><span className="mobile-cell-label" aria-hidden="true">{head[index]}</span><div className="cell-value">{index ? cell : <strong>{cell}</strong>}</div></td>)}</tr>)}</tbody>
  </table></div>
}

function Section({ id, title, intro, children }: { id: typeof contents[number][0]; title: string; intro: string; children: ReactNode }) {
  return <section className="panel docs-section" id={'doc-' + id} aria-labelledby={'doc-title-' + id}>
    <header className="panel-head"><div><h2 id={'doc-title-' + id}>{title}</h2><p>{intro}</p></div></header>
    {children}
  </section>
}

export function Documentation() {
  return <div className="docs">
    <nav className="docs-nav" aria-label="Contenido de la documentación">{contents.map(([id, label]) => <a key={id} href={'#doc-' + id}>{label}</a>)}</nav>
    <div className="docs-body">
      <Section id="proceso" title="Proceso" intro="Una carga avanza por cuatro pasos, de la captura del archivo a la etiqueta en anaquel.">
        <ol className="docs-steps">
          <li><small>Miércoles a lunes</small><strong>Captura</strong><p>BDM valida el Excel y lo envía a revisión.</p></li>
          <li><small>Martes, antes de las 20:00</small><strong>Sanity Check</strong><p>Integridad aprueba o rechaza la carga.</p></li>
          <li><small>Martes por la noche</small><strong>Lote TAG</strong><p>Etiquetas genera el lote y las altas.</p></li>
          <li><small>Miércoles</small><strong>Señalización</strong><p>La tienda coloca las etiquetas en anaquel.</p></li>
        </ol>
        <div className="docs-states">
          <h3>Estados de una carga</h3>
          <div><StatusBadge status="Nuevo" /><ArrowRight size={16} /><StatusBadge status="En revisión" /><ArrowRight size={16} /><StatusBadge status="Aprobado" /><ArrowRight size={16} /><StatusBadge status="Publicado" /></div>
          <p>Desde En revisión, la carga también puede pasar a <StatusBadge status="Rechazado" />. En ese caso BDM corrige el archivo y crea una carga nueva.</p>
          <p>El calendario es el del proceso real. La demostración no bloquea acciones según la fecha.</p>
        </div>
      </Section>
      <Section id="arquitectura" title="Arquitectura" intro="Compara la arquitectura propuesta para producción con la demostración actual."><Architecture /></Section>
      <Section id="mapa" title="Mapa del sistema" intro="Selecciona una burbuja para ver qué hace y con qué se conecta. También puedes arrastrarlas."><BubbleMap /></Section>
      <Section id="perfiles" title="Perfiles" intro="Cada perfil ve solo las secciones de su función. Esta documentación está disponible para todos.">
        <Table head={['Perfil', 'Secciones', 'Acciones']} rows={[
          ['BDM', 'Inicio, Carga de artículos e Histórico', 'Validar, descartar y enviar cargas'],
          ['Integridad', 'Inicio, Sanity Check, Altas y bajas e Histórico', 'Aprobar o rechazar cargas'],
          ['Etiquetas', 'Sanity Check, Etiquetas TAG, Altas y bajas e Histórico', 'Generar el lote TAG, imprimir y registrar bajas'],
        ]} />
      </Section>
      <Section id="archivo" title="Archivo Excel" intro="Formato .xlsx, con un máximo de 2 MB y 2,000 filas de datos. Se lee la primera hoja.">
        <Table head={['Columna', 'Obligatoria', 'Regla']} rows={[
          ['Articulo', 'Sí', 'SKU numérico de 1 a 16 dígitos'],
          ['Departamento', 'Sí', 'Texto'],
          ['Sucursal', 'Sí', 'Código numérico de 1 a 10 dígitos'],
          ['Nombre', 'Sí', 'Nombre de la sucursal'],
          ['Descripcion', 'No', 'Se imprime en la etiqueta. Si falta, se usa el SKU'],
          ['UPC', 'No', '12 dígitos con dígito verificador válido. Si falta, la etiqueta sale sin código de barras'],
          ['Planograma', 'No', 'Se imprime en la etiqueta'],
          ['Proveedor', 'No', 'Se muestra en el detalle de la carga'],
        ]} />
        <p className="docs-text">Un SKU solo puede aparecer una vez por sucursal. Una carga con errores no puede enviarse a revisión.</p>
      </Section>
    </div>
  </div>
}
