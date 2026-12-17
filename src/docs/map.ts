export type Kind = 'perfil' | 'pantalla' | 'datos' | 'evento'
type Node = { label: string; kind: Kind; x: number; y: number; text: string }

// Posiciones en porcentaje del lienzo. En pantallas angostas se intercambian los ejes.
export const nodes = {
  excel: { label: 'Archivo Excel', kind: 'datos', x: 9, y: 56, text: 'Origen de los artículos. Se lee en memoria dentro del navegador, con un máximo de 2 MB y 2,000 filas.' },
  bdm: { label: 'BDM', kind: 'perfil', x: 15, y: 20, text: 'Adjunta el archivo, corrige los errores y envía la carga a revisión.' },
  carga: { label: 'Carga de artículos', kind: 'pantalla', x: 29, y: 46, text: 'Recibe el Excel, muestra el resultado por fila y crea el borrador de la carga.' },
  reglas: { label: 'Reglas de validación', kind: 'datos', x: 27, y: 82, text: 'Revisan columnas, códigos numéricos, duplicados por SKU y sucursal, y el dígito verificador del UPC.' },
  integridad: { label: 'Integridad', kind: 'perfil', x: 43, y: 16, text: 'Aprueba o rechaza las cargas. El rechazo exige un comentario.' },
  sanity: { label: 'Sanity Check', kind: 'pantalla', x: 48, y: 50, text: 'Cola de revisión donde una carga pasa a Aprobado o Rechazado.' },
  storage: { label: 'Datos del navegador', kind: 'datos', x: 51, y: 85, text: 'Cargas y movimientos guardados en localStorage. Cada navegador tiene su propia copia.' },
  etiquetas: { label: 'Etiquetas', kind: 'perfil', x: 66, y: 16, text: 'Genera el lote TAG, imprime las etiquetas y registra las bajas.' },
  tag: { label: 'Etiquetas TAG', kind: 'pantalla', x: 68, y: 50, text: 'Etiquetas de los artículos activos, en formato de 32 por hoja.' },
  movimientos: { label: 'Altas y bajas', kind: 'pantalla', x: 84, y: 34, text: 'Registro de altas por lote TAG y de bajas por sucursal y SKU.' },
  historico: { label: 'Histórico', kind: 'pantalla', x: 74, y: 83, text: 'Trazabilidad de los movimientos, con filtros por sucursal, SKU y tipo.' },
  star: { label: 'Recibo STAR', kind: 'evento', x: 92, y: 68, text: 'La entrada del artículo en recibo es causa de baja. Hoy se registra a mano.' },
  cutin: { label: 'Cut-in comercial', kind: 'evento', x: 92, y: 8, text: 'El cambio comercial del anaquel es la otra causa de baja. Hoy se registra a mano.' },
} satisfies Record<string, Node>

export type NodeId = keyof typeof nodes

export const links: readonly (readonly [NodeId, NodeId])[] = [
  ['bdm', 'carga'], ['excel', 'carga'], ['carga', 'reglas'], ['carga', 'storage'], ['carga', 'sanity'],
  ['integridad', 'sanity'], ['sanity', 'storage'], ['sanity', 'tag'], ['etiquetas', 'tag'], ['etiquetas', 'movimientos'],
  ['tag', 'movimientos'], ['movimientos', 'historico'], ['historico', 'storage'], ['star', 'movimientos'], ['cutin', 'movimientos'],
]

export const neighbors = (id: NodeId): NodeId[] => links.flatMap(([a, b]) => a === id ? [b] : b === id ? [a] : [])
