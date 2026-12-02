# Plan del frontend PSE

1. Modelar el flujo automático descrito en el requerimiento y la presentación. Usar las cinco capturas para identificar Inicio, carga, detalle de filas y Sanity Check.
2. Crear una interfaz React por rol con navegación para carga, aprobaciones, etiquetas, altas y bajas e histórico. Mantener los módulos hermanos HEB Tok, etiquetas por planograma y administración fuera del alcance funcional de artículos sin inventario.
3. Leer el Excel en el navegador y mapear Articulo, Departamento, Sucursal y Nombre. Permitir probarlo desde la pantalla, adjuntar otro, descargar plantilla, descartar y revisar errores por fila.
4. Simular permisos, ventana semanal, alertas, deduplicación, aprobación, lote TAG 32 up y cancelaciones de STAR o por cut-in. Mantener los cambios en almacenamiento local. El piloto descrito es Saltillo y la demo admite el Excel completo.
5. Verificar los casos de uso con pruebas unitarias y una prueba de navegador. Registrar lo que depende de fuentes reales para producción.

## Reglas y trazabilidad

| Fuente | Aplicación en el prototipo |
|---|---|
| Word v1.2 y diagrama del proceso | Artículo de línea activo o no compra, con POG y faltante de cuatro semanas o más. Revisión manual de elegibilidad sin catálogo. Captura miércoles a lunes. Sanity Check martes antes de las 20:00. |
| Presentación, propuestas 1 a 3 | Se prototipa la propuesta automática. Las alternativas manual y semimanual quedan como antecedentes. |
| Capturas de carga y detalle | Archivo, plantilla, listado de cargas, estado por fila, sucursal, artículo, descripción y proveedor cuando los incluya el archivo. |
| Capturas de Inicio y Sanity Check | Accesos, alertas, cola, estatus, comentarios, creador, fecha, vertical y aprobador. |
| Word y presentación, TAG y STAR | Lote semanal con leyenda, descripción, fecha, UPC y planograma, sin precio. Bajas por cut-in o por entrada en recibo SKU-tienda. Consulta por sucursal y vista general. |
| Procedimiento de tienda | Cut-in a partir de 30 % del POG de la categoría, flexibilización en el eje Z hasta 40 %, colocación por Integridad y retiro por jefatura. Se muestra como guía operativa. |

## AWS Well-Architected

Operación con historial local y estados visibles. Seguridad con procesamiento local y roles de demostración. Fiabilidad mediante transiciones explícitas, deduplicación y pruebas. Rendimiento mediante carga diferida del lector y paginación de tablas. Costos y sostenibilidad con frontend estático, sin servicios activos y sin retransmitir el Excel.

Para integraciones reales se requiere un catálogo autorizado, identidad y autorización de servidor, almacenamiento transaccional, hora de corte acordada y contratos para el lote TAG, los avisos STAR y los eventos de cut-in. Los datos de catálogo disponibles se leen del Excel y la elección de perfil es local.
