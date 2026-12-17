# PSE · H-E-B

Consola operativa para personal de tienda. Prioriza el estado de cada carga y la siguiente acción del perfil. La estructura parte de las recomendaciones de la skill `ui-ux-pro-max` para herramientas internas, con la paleta de H-E-B.

## Color

- Blanco y grises neutros cubren las superficies, los bordes y el texto.
- El rojo `#EE0000` pertenece al logotipo. El panel del acceso lo muestra una sola vez, en grande, sobre su mismo rojo, `#EE2824`. Los controles usan `#D40000`, con contraste suficiente para texto blanco.
- El rojo marca la acción principal, la selección, el paso actual y el día de hoy. No se usa como fondo de paneles ni de navegación.
- Verde, ámbar y granate comunican estatus, siempre con texto.

## Tipografía

Rubik en títulos y cifras, Nunito Sans en el resto. Ambas se incluyen en la compilación, sin solicitudes a servicios externos. Las tablas usan cifras tabulares.

## Estructura

- La navegación y el perfil viven en la columna lateral. En pantallas de hasta 820 px, la navegación pasa a una barra inferior.
- Inicio muestra la semana de operación, de miércoles a martes, y una franja de estatus que filtra las cargas.
- Sanity Check muestra la cola y el detalle lado a lado. Hasta 1100 px se ve uno a la vez.
- Cada carga muestra su avance en tres pasos. Las tablas se convierten en fichas en móvil.
- Los paneles son planos, con borde de 1 px y sin sombras.

## Accesibilidad

El foco se mueve al título al cambiar de sección o abrir una carga. Las confirmaciones se anuncian, los objetivos táctiles miden 44 px en móvil y se respeta la preferencia de movimiento reducido.
