# PSE · Artículos sin inventario

Esta carpeta contiene el frontend en React y TypeScript. El [backend](../senalizacion-heb-backend/README.md) es un proyecto Node.js independiente. Mantén las dos carpetas al mismo nivel y abre [senalizacion-heb.code-workspace](senalizacion-heb.code-workspace) para verlas juntas en VS Code.

## Desarrollo local

Usa Node.js 22.13 o posterior. Desde la carpeta que contiene los dos proyectos, abre dos terminales. Ejecuta `npm ci` la primera vez y cuando cambien las dependencias.

En la primera terminal inicia la API.

```sh
cd senalizacion-heb-backend
npm ci
npm run dev
```

En la segunda inicia la interfaz.

```sh
cd senalizacion-heb
npm ci
npm run dev
```

Abre [la aplicación](http://localhost:3000/) y comprueba [el estado de la API](http://localhost:3000/api/health). Vite reenvía `/api` a `http://127.0.0.1:3001`. Para cambiar el destino usa `PSE_API_URL` al iniciar Vite. En cada proyecto, `npm test` ejecuta las pruebas y `npm run build` comprueba los tipos. En el frontend también genera los archivos de distribución.

## Desplegar con Docker Compose

Desde `senalizacion-heb`, con Docker Engine y Compose v2 o Docker Desktop, ejecuta lo siguiente.

```sh
docker compose up --build -d --wait
docker compose ps
curl -fsS http://127.0.0.1:3000/api/health
```

Compose construye ambos proyectos. Puedes indicar otra ruta con `PSE_BACKEND_DIR`. Nginx sirve el frontend y reenvía las solicitudes de la API por la red interna. SQLite se conserva en el volumen `inventory`. El puerto se publica en `127.0.0.1:3000` de forma predeterminada. `PSE_HOST` y `PSE_PORT` permiten ajustar el enlace. Las credenciales y los perfiles son de demostración. Para exponer el servicio a usuarios reales falta integrar la identidad y los permisos de servidor.

Para revisar el servicio usa `docker compose logs --tail=100 -f backend frontend`. Para detenerlo usa `docker compose down`.

## Acceso y recorrido de demostración

Inicia sesión con el usuario `eichibi` y la contraseña `1234`. La sesión se mantiene al recargar la pestaña. El selector **Perfil** permite pasar entre **BDM**, **Integridad** y **Etiquetas** durante el recorrido. Las credenciales son fijas y se incluyen en el frontend para la demostración.

Cada perfil muestra únicamente las secciones de su función:

| Perfil | Secciones visibles | Pantalla de entrada |
| --- | --- | --- |
| BDM | Inicio, Carga de artículos e Histórico | Carga de artículos |
| Integridad | Inicio, Sanity Check, Altas y bajas e Histórico | Sanity Check, filtro En revisión |
| Etiquetas | Sanity Check, Etiquetas TAG, Altas y bajas e Histórico | Sanity Check, filtro Aprobado |

Consulta [DOCUMENTACION.md](DOCUMENTACION.md) para conocer el proceso, los perfiles, las reglas del Excel, el mapa del sistema y la arquitectura actual y propuesta.

El número junto a la pantalla de entrada indica las cargas que esperan una acción del perfil. Para cambiar de perfil, usa el selector **Perfil** de la barra superior.

1. Con el perfil **BDM**, pulsa **Seleccionar archivo** y adjunta un Excel. Puedes usar [CargaSku-2026-02-10.xlsx](tests/fixtures/CargaSku-2026-02-10.xlsx) o descargar la plantilla. Pulsa **Validar archivo**.
2. Revisa el detalle y pulsa **Enviar a Sanity Check**. Si hay errores, confirma el envío de las filas válidas o cancela para conservar el borrador. Puedes descartarlo y subir otro Excel. Se necesita al menos una fila válida para enviar.
3. Selecciona el perfil **Integridad**. Abre la carga en la cola, añade un comentario si corresponde y aprueba.
4. Selecciona el perfil **Etiquetas**. En Sanity Check selecciona el filtro **Aprobado**, abre la carga y elige **Generar lote TAG local**.
5. Abre **Etiquetas TAG** para previsualizar e imprimir. En **Altas y bajas** e **Histórico** consulta los movimientos por sucursal o SKU. Las bajas se reflejan al leer el estatus `5` que STAR establece en la base de Etiquetas. Todos los perfiles tienen acceso de solo lectura a los movimientos que pueden consultar.

La API valida el Excel y guarda las cargas nuevas, los estados, los comentarios y los movimientos en SQLite. Una cookie separa los espacios de cada navegador. El historial anterior se conserva en el navegador. Para procesar una carga anterior en la API, vuelve a subir el Excel original. La conexión con la base real de Etiquetas sigue pendiente.

El lector admite `.xlsx` de hasta 2 MB y 2,000 filas. Usa las columnas **Articulo**, **Departamento**, **Sucursal** y **Nombre**. **Descripcion**, **UPC** y **Proveedor** son opcionales. Sin UPC, la etiqueta se muestra con SKU y sin código de barras. Si el archivo incluye **Estatus en tienda** o **Planograma**, completa esos datos en cada fila. Los datos ausentes del formato original se revisan manualmente. Consulta las [reglas de validación](DOCUMENTACION.md#archivo-excel) o prueba el [ejemplo con errores](public/Ejemplo-SKU.xlsx).
