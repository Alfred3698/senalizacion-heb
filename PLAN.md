# Plan del frontend PSE

1. Modelar el flujo automático descrito en el requerimiento y la presentación. Usar las cinco capturas para identificar Inicio, carga, detalle de filas y Sanity Check.
2. Crear una interfaz React por rol con navegación para carga, aprobaciones, etiquetas, altas y bajas e histórico. Mantener los módulos hermanos HEB Tok, etiquetas por planograma y administración fuera del alcance funcional de artículos sin inventario.
3. Leer el Excel en la API y mapear Articulo, Departamento, Sucursal y Nombre. Permitir probarlo desde la pantalla, adjuntar otro, descargar plantilla, descartar y revisar errores por fila.
4. Simular permisos, ventana semanal, alertas, deduplicación, aprobación, lote TAG de 32 etiquetas por hoja y lectura del estatus 5 de STAR. Guardar las nuevas cargas en SQLite. El piloto descrito es Saltillo y la demo admite el Excel completo.
5. Verificar los casos de uso con pruebas unitarias y una prueba de navegador. Registrar lo que depende de fuentes reales para producción.

## Reglas y trazabilidad

| Fuente | Aplicación en el prototipo |
|---|---|
| Word v1.2 y diagrama del proceso | Artículo de línea activo o no compra, con POG y faltante de cuatro semanas o más. Revisión manual de elegibilidad sin catálogo. Captura miércoles a lunes. Sanity Check martes antes de las 20:00. |
| Presentación, propuestas 1 a 3 | Se prototipa la propuesta automática. Las alternativas manual y semimanual quedan como antecedentes. |
| Capturas de carga y detalle | Archivo, plantilla, listado de cargas, estado por fila, sucursal, artículo, descripción y proveedor cuando los incluya el archivo. |
| Capturas de Inicio y Sanity Check | Accesos, alertas, cola, estatus, comentarios, creador, fecha, vertical y aprobador. |
| TAG y aclaración del flujo STAR | Lote semanal con leyenda, descripción, fecha, UPC y planograma, sin precio. STAR actualiza la base de Etiquetas. El estatus 5 indica la baja del SKU en una sucursal. PSE solo consulta las bajas. |
| Procedimiento de tienda | Cut-in a partir de 30 % del POG de la categoría, flexibilización en el eje Z hasta 40 %, colocación por Integridad y retiro por jefatura. Se muestra como guía operativa. |

## AWS Well-Architected

El frontend se comunica con la API de Node.js para validar el Excel y cambiar los estados. La API usa transacciones de SQLite y comprueba duplicados. Los roles son de demostración.

Para integraciones reales se requiere un catálogo autorizado, identidad y autorización de servidor, almacenamiento transaccional, hora de corte acordada y contratos para el lote TAG y la lectura de configuraciones de la base de Etiquetas. La API consulta el catálogo local por SKU y sucursal y recurre al Excel cuando falta el par. La elección de perfil es local.
