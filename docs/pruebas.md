# Pruebas

## Resumen

Cifras de las ejecuciones del 11-12-2026.

| Capa | Herramientas | Cantidad | Resultado |
| --- | --- | --- | --- |
| Unitarias e integradas | Jest, React Testing Library, MSW | 356 pruebas en 42 archivos | Todas aprobadas |
| Cobertura unitaria | Jest | 99,28 % statements · 97,28 % branches · 99,09 % functions · 99,59 % lines | Sobre el umbral (90 %, y 80 % en branches) |
| End-to-end | Cypress sobre el build | 22 pruebas en 7 archivos | Todas aprobadas |
| Cobertura E2E | vite-plugin-istanbul y nyc | 87,63 % statements · 74,54 % branches · 92,79 % functions · 89,93 % lines | Sobre el mínimo (50 %) |
| Linting | ESLint | Todo el proyecto | Sin errores ni advertencias |
| Integración continua | GitHub Actions | Lint, Jest y Cypress en cada push | Ver la insignia del README |

## Herramientas

| Herramienta | Para qué |
| --- | --- |
| Jest 30 | Ejecutor, aserciones, temporizadores falsos y cobertura, en jsdom (`jest-fixed-jsdom`) |
| React Testing Library 16 | Renderizar componentes y páginas y buscarlos como el usuario: por rol, etiqueta o texto |
| user-event 14 | Clics y teclado como en un navegador |
| jest-dom 8 | Aserciones sobre el DOM (`toBeChecked`, `toHaveTextContent`…) |
| MSW 2 (`msw/node`) | Los manejadores reales de la API responden en las pruebas |
| Cypress 15.21 | Pruebas end-to-end en un navegador real |
| @testing-library/cypress 10 | Las mismas consultas por rol y texto en Cypress |
| vite-plugin-istanbul 9 y nyc 18 | Instrumentación del build de pruebas y reporte de cobertura E2E |

## Estrategia por capas

| Capa | Qué se prueba | Ejemplos |
| --- | --- | --- |
| Datos y reglas | Funciones puras y coherencia de los datos | ISBN-13, fechas y estados de préstamos, copias, validación, errores, formato |
| API simulada | Los manejadores REST y GraphQL tal como responden | Límite de 10 y total, errores 400 y 404, `NOT_FOUND` y `BAD_USER_INPUT`, modos de simulación, prioridad de los errores propios sobre las fallas simuladas |
| Clientes | Cliente HTTP y cliente Apollo contra los manejadores reales | Tiempo límite, cancelación, validación, operación sin validador, normalización de errores |
| Hooks | `useConsulta`, `useDetalleLibro`, `useUsuarios`… con `renderHook` | Carga, error, Reintentar, cambio de género o de id, cancelación sin errores, carrera al volver a un género |
| Componentes y páginas | La interfaz completa con el enrutador y la API simulada | Filtro en la URL, "Mostrando 10 de N", tablas de préstamos, Volver, 404, tema, selector de simulación |
| End-to-end | Flujos completos en un navegador real sobre el build | Ver [Pruebas end-to-end](#pruebas-end-to-end-cypress) |

**Reglas comunes:**
- Siempre MSW con los manejadores reales y un servidor único compartido; los casos especiales (una respuesta inválida, por ejemplo) se agregan con `server.use(...)`. Sin `fetch` simulado ni `MockedProvider`.
- Consultas por rol, etiqueta o texto. Sin `data-testid` ni snapshots.
- El tiempo límite, la respuesta lenta y las fechas se controlan con temporizadores falsos; ninguna prueba espera tiempo real.
- Los valores esperados (cantidades, copias, fechas, estados) se calculan desde los datos del mock y las utilidades, no se escriben a mano.
- La salida de `npm test` no tiene advertencias de `act()`, de MSW ni errores de consola.

## Infraestructura de pruebas

- [`src/test/configuracion.js`](../src/test/configuracion.js): inicia el servidor MSW (una petición sin manejador hace fallar la prueba), deja la demora del mock en 0 ms y, después de cada prueba, restaura los globales, los manejadores, el almacenamiento y la caché de Apollo.
- [`src/test/renderizar.jsx`](../src/test/renderizar.jsx): monta un componente o la aplicación completa en un enrutador en memoria, dentro de `StrictMode` como en el navegador.
- [`src/test/temporizadores.js`](../src/test/temporizadores.js): simula solo la fecha (`simularSoloFecha`) o avanza los temporizadores falsos dentro de `act`.
- [`src/test/peticiones.js`](../src/test/peticiones.js) y [`definiciones.js`](../src/test/definiciones.js): cuentan las peticiones recibidas por ruta y leen los valores de las listas de datos por su rol.

## Archivos de prueba

Cantidad de pruebas por archivo (las pruebas con `it.each` cuentan cada caso).

| Archivo | Pruebas |
| --- | --- |
| `mocks/handlers.test.js` | 39 |
| `mocks/datos.test.js` | 9 |
| `services/clienteHttp.test.js` | 18 |
| `services/clienteApollo.test.js` | 16 |
| `services/tiempoLimite.test.js` | 8 |
| `hooks/useConsulta.test.jsx` | 10 |
| `hooks/useDetalleLibro.test.jsx` | 6 |
| `hooks/useLibrosDelGenero.test.jsx`, `useUsuarios.test.jsx`, `useVolver.test.jsx` | 2 cada uno |
| `hooks/useGeneros.test.jsx` | 1 |
| `pages/Libros.test.jsx` | 13 |
| `pages/Libro.test.jsx` | 11 |
| `pages/Usuarios.test.jsx` | 7 |
| `pages/NoEncontrado.test.jsx` | 4 |
| `pages/Inicio.test.jsx` | 2 |
| `components/` (12 archivos) | 46 |
| `utils/` (12 archivos) | 154 |
| `arranque.test.js` | 4 |
| `test/humo.test.jsx` | 2 |
| **Total** | **356** |

## Cobertura unitaria

`npm run test:coverage` genera el reporte en `coverage/` (abrir `coverage/index.html`) y falla si algún porcentaje queda bajo el umbral: 90 % en statements, functions y lines, y 80 % en branches.

| Métrica | Cobertura |
| --- | --- |
| Statements | 99,28 % (554/558) |
| Branches | 97,28 % (323/332) |
| Functions | 99,09 % (218/220) |
| Lines | 99,59 % (494/496) |

Se excluyen solo [`main.jsx`](../src/main.jsx) (llama a `arrancar()`, que sí tiene pruebas), [`mocks/browser.js`](../src/mocks/browser.js) (registra el Service Worker, que no existe en jsdom), [`config/entorno.js`](../src/config/entorno.js) (Jest lo reemplaza por su versión de pruebas) y los archivos e infraestructura de pruebas (`src/test/`). Sin comentarios `istanbul ignore`.

Las ramas sin cubrir más relevantes son las de una cancelación ocurrida justo durante la lectura del cuerpo o justo después de llegar la respuesta: MSW no permite provocar esos instantes sin reemplazar `fetch`, y las reglas del proyecto no lo permiten. El código las maneja igual.

## Pruebas end-to-end (Cypress)

Corren contra el build real servido con `vite preview` en `127.0.0.1:4173`, con la base de GitHub Pages y la API simulada funcionando en el navegador, sin `cy.intercept` ni fixtures.

| Archivo | Pruebas | Recorrido |
| --- | --- | --- |
| [`humo.cy.js`](../cypress/e2e/humo.cy.js) | 1 | Inicio → Libros (REST) → Usuarios (GraphQL) |
| [`filtro.cy.js`](../cypress/e2e/filtro.cy.js) | 4 | Primer género por defecto, cambio de género en la URL, "Mostrando 10 de 13", recarga y género inexistente |
| [`libros.cy.js`](../cypress/e2e/libros.cy.js) | 4 | Datos de la tarjeta, sin copias, libro sin préstamos, detalle con año, sinopsis, copias y préstamos con su estado, y enlace del género |
| [`usuarios.cy.js`](../cypress/e2e/usuarios.cy.js) | 4 | Resumen, orden por nombre, préstamos de un usuario, usuario sin préstamos y enlace al libro |
| [`navegacion.cy.js`](../cypress/e2e/navegacion.cy.js) | 5 | Menú, Volver con y sin historial, entrada directa y recarga, libro inexistente o inválido y página 404 |
| [`errores.cy.js`](../cypress/e2e/errores.cy.js) | 3 | Error del servidor en Libros (REST), sin conexión en Usuarios (GraphQL), ambos con Reintentar, y respuesta lenta |
| [`tema.cy.js`](../cypress/e2e/tema.cy.js) | 1 | Modo oscuro, recarga, navegación y vuelta a claro |

**Reglas:**
- Consultas de `@testing-library/cypress` por rol y texto, sin `data-testid` ni selectores CSS.
- Valores esperados calculados desde los datos del mock y las utilidades ([`cypress/support/biblioteca.js`](../cypress/support/biblioteca.js)).
- Las pruebas que revisan fechas fijan solo la fecha con `cy.clock(fecha, ['Date'])`: las fechas mostradas coinciden con las que calcula la prueba y las demoras del mock siguen corriendo.
- Sin `cy.wait(milisegundos)`, sin manejador de `uncaught:exception` (un error sin capturar de la aplicación hace fallar la prueba) y cada prueba parte con `cy.visit`.
- **Fuera de la capa E2E:** el modo "Sin respuesta" (exigiría esperar 15 s reales) y las respuestas con datos incompletos (necesitarían `cy.intercept`). Ambos están probados en Jest.

### Cobertura E2E

Se mide sobre el código que ejecuta Cypress, con un reporte propio, separado del de Jest:

1. `npm run build:e2e` compila en `dist-e2e/` con el modo `e2e`, que instrumenta `src/` con `vite-plugin-istanbul`. El build publicado (`dist/`) nunca lleva instrumentación.
2. Durante cada prueba, [`cypress/support/cobertura.js`](../cypress/support/cobertura.js) toma los contadores de `window.__coverage__`, también antes de una recarga, y los envía a la tarea de Node [`cypress/cobertura.js`](../cypress/cobertura.js), que los acumula en `.nyc_output/`.
3. Al terminar, [`scripts/e2e.js`](../scripts/e2e.js) genera el reporte con `nyc` en `coverage-e2e/` y aplica el mínimo de [`.nycrc.json`](../.nycrc.json): 50 % en las cuatro métricas.

| Métrica | Cobertura |
| --- | --- |
| Statements | 87,63 % (482/550) |
| Branches | 74,54 % (205/275) |
| Functions | 92,79 % (206/222) |
| Lines | 89,93 % (438/487) |

### Cómo ejecutarlas

```bash
npm run test:e2e      # build instrumentado, vite preview, Cypress sin interfaz y reporte de cobertura E2E
npm run cypress:open  # build instrumentado, vite preview y panel interactivo de Cypress (sin reporte)
```

`npm run test:e2e` termina con código 0 si todas las pruebas pasan y la cobertura supera el mínimo, y con un código distinto de 0 si una prueba falla o la cobertura queda bajo el mínimo (comprobado provocando una falla). El servidor de `vite preview` se cierra al terminar en ambos casos.

## Integración continua

[`.github/workflows/ci.yml`](../.github/workflows/ci.yml) corre en cada push (salvo a `gh-pages`, que solo tiene el sitio compilado) y en cada pull request a `main`. Tiene tres trabajos en paralelo, con los mismos comandos del equipo local y Node desde `.nvmrc`:

| Trabajo | Comando | Artefacto |
| --- | --- | --- |
| Lint (ESLint) | `npm run lint` | — |
| Pruebas unitarias (Jest) | `npm run test:coverage` | `cobertura-unitarias` (reporte HTML) |
| Pruebas E2E (Cypress) | `npm run test:e2e` | `cobertura-e2e` (reporte HTML) y, si algo falla, `capturas-cypress` |

El flujo tiene solo permiso de lectura del repositorio, no usa secretos ni guarda las credenciales de Git, y un push nuevo cancela la ejecución anterior de la misma rama. Los artefactos se descargan desde la ejecución, en la pestaña *Actions* del repositorio, y se conservan 7 días.
