# PSE · Artículos sin inventario

Frontend React y TypeScript para la demostración del flujo de señalización. Véase [PLAN.md](PLAN.md) para la trazabilidad de requerimientos.

## Desplegar con Docker Compose

Necesitas Docker Engine con Compose v2 o Docker Desktop. Durante la primera compilación, Docker descarga las imágenes base y las dependencias públicas de npm y SheetJS.

Desde la raíz del repositorio:

```sh
cd pse-articulos-sin-inventario
docker compose up --build -d --wait
```

Abre la aplicación en [http://127.0.0.1:3000/](http://127.0.0.1:3000/). Docker ejecuta las pruebas y la compilación de React antes de iniciar Nginx sin privilegios. El puerto 3000 se publica por HTTP en todas las interfaces IPv4 del servidor. En un VPS, abre `http://IP_PUBLICA:3000/` y permite TCP 3000 en el firewall para las IP autorizadas.

Para limitar el servicio a la interfaz local, ejecuta `PSE_HOST=127.0.0.1 docker compose up -d --wait`.

Comprueba el contenedor:

```sh
docker compose ps
curl -fsSI http://127.0.0.1:3000/
```

Para servirlo con un dominio, limita el puerto 3000 a la interfaz local, apunta el DNS a tu servidor y configura en el mismo servidor un proxy inverso con HTTPS que reenvíe al puerto local 3000. Sirve la app en la raíz del dominio. El acceso y las cargas se administran en el navegador para la demo. Un despliegue con usuarios y permisos reales requiere autenticación y autorización de servidor.

Si el puerto 3000 está ocupado, usa `PSE_PORT=3001 docker compose up --build -d --wait` y ajusta la URL o el proxy.

### Operación

| Acción | Comando desde esta carpeta |
| --- | --- |
| Actualizar tras obtener una nueva versión | `docker compose up --build -d --wait` |
| Revisar los logs | `docker compose logs --tail=100 -f frontend` |
| Detener el despliegue | `docker compose down` |

## Desarrollo local

Con Node.js 22.13 o posterior, ejecuta desde esta carpeta:

```sh
npm ci
npm test
npm run build
npm run dev
```

Vite también usa el puerto 3000. Detén el contenedor antes de usarlo, o ejecuta `npm run dev -- --port 3001` para usar otro puerto.

## Acceso y recorrido de demostración

Inicia sesión con el usuario `eichibi` y la contraseña `1234`. La sesión se mantiene al recargar la pestaña. El selector **Perfil** permite pasar entre **BDM**, **Integridad** y **Etiquetas** durante el recorrido. Las credenciales son fijas y se incluyen en el frontend para la demostración.

Cada perfil muestra únicamente las secciones de su función:

| Perfil | Secciones visibles | Pantalla de entrada |
| --- | --- | --- |
| BDM | Inicio, Carga de artículos e Histórico | Carga de artículos |
| Integridad | Inicio, Sanity Check, Altas y bajas e Histórico | Sanity Check, filtro En revisión |
| Etiquetas | Sanity Check, Etiquetas TAG, Altas y bajas e Histórico | Sanity Check, filtro Aprobado |

La sección **Documentación** está disponible para todos los perfiles. Incluye el proceso, la arquitectura actual y la propuesta, el mapa del sistema y las reglas del archivo.

El número junto a la pantalla de entrada indica las cargas que esperan una acción del perfil. El perfil se cambia desde el selector **Perfil**, al pie de la columna lateral o en la parte superior en móvil.

1. Con el perfil **BDM**, pulsa **Seleccionar archivo** y adjunta un Excel. Puedes usar [CargaSku-2026-02-10.xlsx](../requerimientos/CargaSku-2026-02-10.xlsx) o descargar la plantilla. Pulsa **Validar archivo**.
2. Revisa el detalle y pulsa **Enviar a Sanity Check**.
3. Selecciona el perfil **Integridad**. Abre la carga en la cola, añade un comentario si corresponde y aprueba.
4. Selecciona el perfil **Etiquetas**. En Sanity Check selecciona el filtro **Aprobado**, abre la carga y elige **Generar lote TAG local**.
5. Abre **Etiquetas TAG** para previsualizar e imprimir. En **Altas y bajas** puedes registrar manualmente una baja por recibo STAR o cut-in. Confirma el resultado en **Histórico** y filtra por sucursal o SKU.

Las nuevas sesiones comienzan sin cargas. El navegador guarda los registros importados, estados, comentarios, lotes y movimientos en `localStorage` para el origen de la app. El Excel se lee en memoria en el navegador. Las acciones se habilitan automáticamente según el perfil y el estado de la carga. El lote y las bajas se registran mediante acciones del usuario.

El lector admite `.xlsx` de hasta 2 MB y 2,000 filas. Usa las columnas **Articulo**, **Departamento**, **Sucursal** y **Nombre**. **Descripcion**, **UPC**, **Planograma** y **Proveedor** son opcionales. Si el Excel original carece de UPC, la etiqueta se muestra con SKU y sin código de barras. La elegibilidad comercial se revisa manualmente durante la demo.
