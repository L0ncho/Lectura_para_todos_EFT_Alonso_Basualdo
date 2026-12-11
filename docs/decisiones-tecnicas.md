# Decisiones técnicas

## Organización

- **Capas separadas:** datos simulados ([`mocks/`](../src/mocks)), clientes y consultas ([`services/`](../src/services)), hooks ([`hooks/`](../src/hooks)), páginas ([`pages/`](../src/pages)) y componentes ([`components/`](../src/components)). Las reglas de negocio son funciones puras en [`utils/`](../src/utils), con pruebas propias.
- **Una sola fuente para cada regla:** las copias disponibles, las fechas y el estado de un préstamo ([`utils/prestamos.js`](../src/utils/prestamos.js)) los usan la API simulada, la interfaz y las pruebas (Jest y Cypress). Lo mismo con los mensajes de error ([`config/mensajes.js`](../src/config/mensajes.js)) y el límite de libros por género ([`config/api.js`](../src/config/api.js)).
- **`datos.js` solo tiene datos:** nada se calcula ahí, así las copias prestadas y disponibles nunca quedan desalineadas con los préstamos.
- **Arranque con pruebas:** [`main.jsx`](../src/main.jsx) solo llama a `arrancar()`. [`arranque.js`](../src/arranque.js) inicia la API simulada y monta la aplicación, o un aviso si el navegador no permite Service Workers; recibe sus dependencias, así que se prueba en Jest.

## Capa de datos

Reglas comunes a REST y GraphQL:

- **Tiempo límite de 15 s** por petición, incluida la lectura del cuerpo ([`tiempoLimite.js`](../src/services/tiempoLimite.js)). Al vencer, el error es "tiempo agotado" con Reintentar. Supera con holgura la respuesta lenta del simulador (4 s).
- **Cancelación:** al salir de una página o cambiar de género, la petición en curso se cancela y su resultado se descarta. Una cancelación nunca se muestra como error.
- **Validación de toda respuesta** antes de usarla ([`validacion.js`](../src/utils/validacion.js)): tipos, ISBN válido, que las copias cuadren (prestadas + disponibles = totales, un prestatario por copia prestada), fechas reales y devolución no anterior al préstamo, y no más de 10 libros por género. Una respuesta inválida produce "datos incompletos", nunca una página rota. El cliente REST exige un validador para cada ruta y el cliente Apollo rechaza las operaciones que no lo tienen.
- **Errores normalizados** a `{ tipo, estado, mensaje }` ([`errores.js`](../src/utils/errores.js)), con los textos del catálogo único de mensajes.
- **Sin caché con vencimiento:** el caso no la pide. Cada visita consulta al servidor (en Apollo, `network-only`), y así el selector de simulación afecta siempre a la siguiente consulta.
- **Misma forma para las páginas:** `useConsulta` (REST) y `useConsultaGraphql` devuelven `{ datos, cargando, error, reintentar }`, y las páginas muestran todos los estados con [`EstadoConsulta`](../src/components/EstadoConsulta.jsx).
- **Límite en la API:** el máximo de 10 libros por género lo aplica la API REST (`limite`, por defecto y máximo 10), que entrega además el total. Así la interfaz nunca recibe más de lo que debe mostrar y puede indicar "Mostrando 10 de N".

## Interfaz

- **Rutas con carga diferida:** cada página se descarga al visitarla, y Apollo se descarga junto con las páginas que usan GraphQL.
- **Estado en la URL:** el género elegido (`?genero=`) se puede compartir y sobrevive a la recarga. Cambiar de género reemplaza la entrada del historial, así "Volver" no recorre géneros.
- **Volver seguro:** vuelve a la página anterior solo si es del sitio; si se entró directo, lleva a una ruta de respaldo.
- **Distribución a dos columnas** en pantallas desde 1024 px (géneros y libros; ficha y préstamos), en un ancho máximo de 80 rem para que las tablas y las tarjetas no se estiren de borde a borde. Los párrafos largos se limitan a entre 60 y 70 caracteres por línea.
- **Tema claro y oscuro** con variables de color: azul tinta y ámbar. Un script en el `<head>` aplica el tema guardado antes del primer pintado, sin destello; su clave y sus valores salen de [`utils/tema.js`](../src/utils/tema.js).
- **GitHub Pages:** base del repositorio, `404.html` copiado de `index.html` para recargar rutas internas y Service Worker registrado con la base.

## Accesibilidad

- Encabezados en orden (h1 por página, h2 y h3 por sección y tarjeta), regiones con nombre y tarjetas (`article`) nombradas por su título.
- Tablas con `caption` y encabezados de columna y de fila (`scope`).
- El estado de un préstamo (Vigente o Vencido) y la falta de copias se leen como texto, no solo por el color. La página actual del menú se marca con `aria-current` y subrayado.
- El filtro de géneros son radios nativos dentro de un `fieldset` con `legend`: una parada de Tab y flechas.
- La carga se anuncia con `role="status"`, los errores con `role="alert"` y la cantidad de libros con una región `aria-live` que se mantiene montada al cambiar de género.
- Foco visible en todos los controles y contraste de al menos 4,5:1 en los dos temas (el par más bajo es 6,57:1).

## Pruebas, linting e integración continua

- **Jest con MSW real:** las pruebas usan los mismos manejadores de la API que el navegador, sin `fetch` simulado ni `MockedProvider`. Las consultas son por rol, etiqueta o texto, y el tiempo y las fechas se controlan con temporizadores falsos. Detalle en [Pruebas](pruebas.md).
- **Cypress contra el build real** servido con `vite preview` y MSW en el navegador, sin `cy.intercept`: las fallas se eligen en el selector de simulación, como lo haría el usuario.
- **Cobertura E2E con una tarea propia:** `vite-plugin-istanbul` instrumenta solo un build aparte (`dist-e2e/`), Cypress envía los contadores a una tarea de Node que los acumula y `nyc` genera el reporte y aplica el mínimo. Se descartó `@cypress/code-coverage` porque obligaba a instalar webpack y babel-loader solo para esto. `dist/`, lo que se publica, nunca lleva instrumentación.
- **ESLint** con configuración separada por entorno (aplicación, pruebas de Jest, Cypress y Node) y reglas propias (`eqeqeq`, `prefer-const`, `no-var`, `no-console`, que en `src/` solo permite `console.warn` y `console.error`), que rigen también en los mocks y las pruebas.
- **Integración continua** en cada push (salvo a `gh-pages`) y en cada pull request a `main`, con los mismos comandos del equipo local. Ver [Pruebas](pruebas.md#integración-continua).

## Fuera de alcance

- **Inicio de sesión, alta, edición o baja** de libros, usuarios o préstamos: el caso es solo de consulta.
- **Búsqueda o filtros en Usuarios:** el requisito es listar; se agregó solo un resumen con cifras.
- **Paginación de libros:** el requisito fija un máximo de 10 por género.
- **Premios y calificaciones de los libros:** serían datos reales difíciles de verificar (premios) o inventados sin una fuente (calificaciones), y no responden a ningún requisito.
