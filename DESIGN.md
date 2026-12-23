# PSE · H-E-B

Consola de señalización en tienda. La composición toma como referencia [PoloTab](https://www.polotab.com/). La tipografía y la paleta corresponden al manual H-E-B Core DS 1.0.0. Las variables compartidas viven en [tokens.css](src/tokens.css).

## Identidad y tipografía

- El rojo H-E-B `#E1251B` identifica la marca, la navegación y las acciones principales. El cyan se reserva para avisos informativos y el estado «En revisión». Los estados combinan texto y color.
- La interfaz usa Open Sans. Montserrat se reserva para «PSE» en mayúsculas junto al logotipo H-E-B. Ambas familias se incluyen en el proyecto. Las cifras se alinean con números tabulares.
- Los títulos usan peso 800. El título de acceso mide 32/40 px, los de página 26/34 px, los de sección 24/32 px y los de tarjeta 18/24 px. Cada par indica tamaño e interlineado.
- Los subtítulos usan 20/28 px, el cuerpo y las descripciones 16/24 px y las notas 12/16 px, todos en peso 400. Las etiquetas usan 14/20 px en peso 600. Los botones de acción y los antetítulos usan 14/20 px en peso 800. Los antetítulos se escriben en mayúsculas.

## Composición

- El acceso muestra el formulario centrado sobre un fondo rojo con productos de supermercado en los bordes.
- La barra superior conserva la marca y el perfil. Hasta 880 px la navegación pasa a la parte inferior. Las tablas se presentan como fichas hasta 640 px.
- El área de trabajo tiene un ancho máximo de 1272 px. Los paneles usan esquinas de 24 px y las acciones principales miden al menos 48 px de alto.
- En Sanity Check, la cola y el detalle se presentan juntos en escritorio y por separado hasta 1100 px.
- La impresión de etiquetas conserva cuatro columnas y ocho filas por hoja carta.

## Accesibilidad

El foco sigue al título al cambiar de sección o abrir una carga. Las confirmaciones se anuncian, el movimiento se adapta a la preferencia del sistema y los estados se identifican también por su nombre.
