export async function downloadTemplate() {
  const { utils, writeFile } = await import('xlsx')
  const workbook = utils.book_new()
  const sheet = utils.aoa_to_sheet([['Articulo', 'Departamento', 'Sucursal', 'Nombre', 'Descripcion', 'UPC', 'Planograma', 'Proveedor', 'Estatus en tienda']])
  sheet['!cols'] = [18, 24, 14, 30, 32, 16, 18, 24, 22].map(wch => ({ wch }))
  utils.book_append_sheet(workbook, sheet, 'Carga')
  writeFile(workbook, 'Plantilla-PSE.xlsx')
}
