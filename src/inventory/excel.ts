import { validateRows } from './model.ts'

export async function readExcel(file: File) {
  if (!/\.xlsx$/i.test(file.name)) throw new Error('Selecciona un archivo Excel con extensión .xlsx.')
  if (file.size > 2_000_000) throw new Error('El tamaño máximo es de 2 MB.')
  const { read, utils } = await import('xlsx')
  let matrix: unknown[][]
  try {
    const data = await file.arrayBuffer()
    const bytes = new Uint8Array(data)
    if (bytes[0] !== 0x50 || bytes[1] !== 0x4b) throw new Error('Firma inválida')
    const workbook = read(data, { sheetRows: 2002, sheets: 0 })
    const sheet = workbook.Sheets[workbook.SheetNames[0]]
    matrix = utils.sheet_to_json<unknown[]>(sheet, { header: 1, raw: false, defval: '' })
  } catch {
    throw new Error('No se pudo leer el archivo. Abre y guarda una copia como .xlsx.')
  }
  if (matrix.length > 2001) throw new Error('El límite es de 2,000 filas de datos.')
  return validateRows(matrix)
}

export async function downloadTemplate() {
  const { utils, writeFile } = await import('xlsx')
  const workbook = utils.book_new()
  utils.book_append_sheet(workbook, utils.aoa_to_sheet([['Articulo', 'Departamento', 'Sucursal', 'Nombre', 'Descripcion', 'UPC', 'Planograma', 'Proveedor']]), 'Carga')
  writeFile(workbook, 'Plantilla-PSE.xlsx')
}
