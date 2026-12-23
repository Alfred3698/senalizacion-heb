# PSE · Proceso de Señalización Eficiente

Esta guía describe cómo pasar de un archivo de artículos sin inventario a las etiquetas de anaquel y cómo consultar las bajas de STAR. Para iniciar la demostración, consulta el [README](README.md#desarrollo-local).

## Proceso semanal

| Cuándo | Etapa | Responsable y acción |
| --- | --- | --- |
| Miércoles a lunes | Captura | BDM adjunta el Excel, valida los registros y envía la carga a revisión. |
| Martes antes de las 20:00 | Sanity Check | Integridad revisa la carga y la aprueba o rechaza. |
| Martes por la noche | Lote TAG | Etiquetas genera el lote y registra las altas al publicarlo. |
| Miércoles | Señalización | El personal de tienda coloca las etiquetas en el anaquel. |

Este calendario corresponde a la operación en tienda. En la demostración puedes recorrer todas las etapas el mismo día con el selector **Perfil**.

### Estados de una carga

**Nuevo → En revisión → Aprobado → Publicado**

Al validar el archivo, BDM obtiene un borrador en estado **Nuevo**. Puede descartarlo o enviar las filas válidas a revisión. Si alguna tiene errores, la aplicación pide confirmar su exclusión.

Desde **En revisión**, Integridad también puede elegir **Rechazado**. Debe escribir el motivo para que BDM pueda corregir el archivo y crear una carga nueva.

## Perfiles

| Perfil | Secciones visibles | Acciones |
| --- | --- | --- |
| BDM | Inicio, Carga de artículos e Histórico | Validar archivos, descartar borradores y enviar cargas a revisión. |
| Integridad | Inicio, Sanity Check, Altas y bajas e Histórico | Aprobar o rechazar cargas. |
| Etiquetas | Sanity Check, Etiquetas TAG, Altas y bajas e Histórico | Generar el lote TAG, imprimir etiquetas y consultar movimientos. |

## Archivo Excel

En **Carga de artículos**, descarga la plantilla o usa el [archivo de ejemplo](tests/fixtures/CargaSku-2026-02-10.xlsx). El sistema lee la primera hoja de un archivo `.xlsx` de hasta **2 MB** y **2,000 filas de datos**, además de los encabezados.

| Columna | Obligatoria | Regla o uso |
| --- | --- | --- |
| `Articulo` | Sí | SKU numérico de 1 a 16 dígitos. |
| `Departamento` | Sí | Texto con el departamento del artículo. |
| `Sucursal` | Sí | Código numérico de 1 a 10 dígitos. |
| `Nombre` | Sí | Nombre de la sucursal. |
| `Descripcion` | No | Se imprime en la etiqueta. Si falta, se usa el SKU. |
| `UPC` | No | Debe tener 12 dígitos y un dígito verificador válido. Si falta, la etiqueta se imprime sin código de barras. |
| `Planograma` | Si se incluye la columna | Indica el planograma asignado. Una celda vacía o «Sin planograma» invalida la fila. Se admite el encabezado `POG`. |
| `Proveedor` | No | Aparece en el detalle de la carga. |
| `Estatus en tienda` | Si se incluye la columna | Se aceptan «Activo» y «No compra». «Inactivo» invalida la fila. Un valor vacío o desconocido requiere corrección. |

Un SKU puede figurar en varias sucursales, pero solo una vez por sucursal en el mismo archivo. La API consulta el estatus y el planograma por SKU y sucursal en la tabla local `store_catalog`. Si no encuentra el par, valida los datos disponibles en el Excel. Si falta alguna columna, ese dato se revisa en Sanity Check. La tabla se crea vacía y aún no recibe información del catálogo corporativo. El estatus comercial del SKU es independiente de las bajas de etiquetas que comunica STAR.

Para probar la validación, descarga el [ejemplo con errores](public/Ejemplo-SKU.xlsx) y selecciona **Validar archivo**. La fila 2 es válida, la 3 tiene un SKU inactivo en otra sucursal, la 4 carece de planograma y la 5 presenta ambos problemas. **Solo errores** muestra los registros inválidos y la columna **Causa** detalla cada problema.

### Envío a Sanity Check

- Si todas las filas son válidas, **Enviar a Sanity Check** envía la carga completa.
- Cuando hay filas válidas e inválidas, el envío pide confirmación y muestra cuántas filas se enviarán y cuántas quedarán fuera. En el ejemplo se envía la fila 2 y se excluyen las filas 3, 4 y 5. La exclusión se aplica a cada combinación de SKU y sucursal. Una fila con dos errores se cuenta una sola vez.
- **Cancelar** conserva el borrador completo. Para sustituirlo, elige **Descartar borrador** y confirma **Descartar y cargar otro**. Si todas las filas tienen errores, el envío está deshabilitado.

Al confirmar un envío parcial, la carga conserva las filas válidas con su numeración original y el total de filas excluidas. Solo las válidas pasan a revisión y pueden generar etiquetas si Integridad aprueba la carga. El Excel original permanece intacto.

## Mapa del sistema

```mermaid
flowchart TD
    bdm[BDM] --> carga[Carga de artículos]
    excel[Archivo Excel] --> carga
    carga --> reglas[API de validación]
    reglas -->|Filas válidas| sanity[Sanity Check]
    integridad[Integridad] --> sanity
    sanity -->|Carga aprobada| tag[Etiquetas TAG]
    etiquetas[Etiquetas] --> tag
    tag -->|Altas del lote| movimientos[Altas y bajas]
    star[STAR] -->|Actualiza el artículo de la sucursal| db[(Base de datos de Etiquetas)]
    db -->|Estatus 5| baja[Baja de la configuración]
    baja -->|Retirar de etiquetas activas| tag
    baja --> movimientos
    etiquetas -->|Consulta| movimientos
    movimientos --> historico[Histórico]
    reglas -.-> storage[(SQLite)]
    sanity -.-> storage
    historico -.-> storage
```

**Carga de artículos** muestra el resultado de la validación por fila. **Sanity Check** reúne las cargas para revisión y permite a Etiquetas abrir las aprobadas para generar el lote. La publicación registra una sola alta por combinación activa de SKU y sucursal.

**Etiquetas TAG** permite consultar e imprimir las etiquetas activas, 32 por hoja.

### Bajas automáticas por STAR

1. STAR actualiza el registro del artículo en la tabla de configuraciones activas de la base de datos de Etiquetas.
2. El estatus `5` indica que ese SKU salió de la configuración de artículos sin inventario para esa sucursal. El lote conserva su estado **Publicado**.
3. La etiqueta sale de la lista activa y de la impresión. **Altas y bajas** e **Histórico** muestran la baja junto con el alta original. Ambos reportes permiten filtrar por sucursal, SKU y movimiento.

Ningún perfil puede solicitar, confirmar o editar una baja desde PSE. Las lecturas repetidas de la misma configuración generan un único movimiento. Las demás sucursales y las altas posteriores del mismo artículo conservan su propio estatus.

### Histórico de artículos

Busca por SKU, descripción, UPC, sucursal o nombre del archivo de carga. Los conteos de **Todos**, **Altas** y **Bajas** se actualizan con la búsqueda, la sucursal y las fechas. El rango incluye ambos días en horario de Monterrey. Los movimientos sin fecha se muestran al final y se excluyen al filtrar por fecha.

Selecciona una fila para ver el estado actual de la etiqueta y todos los movimientos de ese SKU en esa sucursal, incluso los que están fuera del filtro. El archivo y la fila identifican la carga original. En una baja, el motivo identifica el aviso de STAR. Al cerrar el detalle se conserva la consulta.

**Exportar Excel** descarga todas las páginas de la consulta en el orden elegido.

## Arquitectura

### Demostración actual

Vite en desarrollo y Nginx en Docker reenvían las rutas `/api` al [backend independiente](../senalizacion-heb-backend/README.md). El servidor lee el Excel, valida las filas, comprueba duplicados y guarda el borrador en SQLite. El navegador presenta los resultados y genera las descargas. Al enviar solo comunica el identificador y la acción. La API revisa si el catálogo cambió, aplica las reglas al borrador guardado y conserva las filas que corresponden.

Una cookie separa los datos de cada navegador. El frontend consulta el estado al volver a la ventana y al cambiar de perfil. Las cargas anteriores de `localStorage` siguen visibles y sus borradores se pueden descartar. Para incluirlas en el flujo nuevo hay que validar de nuevo el Excel original.

En la demostración, una configuración externa con `configuration.status` igual a `5` en el alta genera una baja cuando la API lee el estado. Si existe `configuration.changedAt`, se usa esa fecha. Ninguna ruta de usuario permite escribir una baja. La conexión real con la base de Etiquetas está pendiente.

### Propuesta para producción

```mermaid
flowchart LR
    navegador[Navegador] -->|HTTPS| web
    subgraph IIS en Windows Server
        web[Frontend React y TypeScript] -->|JSON| api[ASP.NET Core Web API en C#]
    end
    api -->|SQL| db[(SQL Server)]
    star[STAR] -->|Estatus 5| etiquetas[(Base de datos de Etiquetas)]
    api -->|Consultar configuraciones| etiquetas
```

IIS publicaría el frontend y alojaría la API. El navegador llamaría a la API para verificar la identidad y los permisos, aplicar las reglas y cambiar el estado de las cargas. La API consultaría los cambios de estatus que STAR escribe en la base de Etiquetas.

La propuesta de ASP.NET Core, SQL Server e IIS sigue pendiente. La implementación de demostración usa Node.js y SQLite.
