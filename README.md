# Lecturas para Todos · Consulta de biblioteca

[![Integración continua](https://github.com/L0ncho/Lectura_para_todos_EFT_Alonso_Basualdo/actions/workflows/ci.yml/badge.svg)](https://github.com/L0ncho/Lectura_para_todos_EFT_Alonso_Basualdo/actions)

Aplicación de una sola página (SPA) en React para consultar la biblioteca "Lecturas para Todos". Muestra los libros filtrados por género literario (como máximo 10 por género), con sus copias prestadas y disponibles y los usuarios que los tienen, el detalle de cada libro con su sinopsis y sus préstamos, y los usuarios con los libros que tienen en préstamo y sus fechas. Es solo de consulta: no hay inicio de sesión ni se crean, editan o borran datos.

El listado por género se consume desde una **API REST** y los detalles con relaciones (libro con sus préstamos, usuarios con sus libros) desde una **API GraphQL**. Ambas se simulan con MSW (Mock Service Worker) en el navegador, con demoras realistas y fallas que se pueden provocar desde la interfaz.

- **Sitio publicado:** https://l0ncho.github.io/Lectura_para_todos_EFT_Alonso_Basualdo/
- **Repositorio:** https://github.com/L0ncho/Lectura_para_todos_EFT_Alonso_Basualdo

## Revisión rápida

Un recorrido por el sitio para ver sus funciones en unos minutos. Conviene abrir las herramientas de desarrollo del navegador en la pestaña *Network* para ver las peticiones. El selector **"Simulación de la API"** está en el pie de página.

1. **Libros por género (REST):** desde Inicio, pulsa **Ver libros por género**. Se piden los géneros (`GET …/api/generos`) y los libros del primero (`GET …/api/libros?genero=fantasia&limite=10`). Fantasía tiene 13 libros: se muestran 10 y el texto dice "Mostrando 10 de 13 libros". Cada tarjeta trae título, autor, ISBN, copias prestadas y disponibles y quiénes tienen el libro.
2. **Filtro:** elige **Novela (9)**. La URL queda con `?genero=novela` y al recargar el género se mantiene.
3. **Detalle del libro (GraphQL):** pulsa **Ver préstamos** en cualquier libro. Una sola petición `POST …/graphql` trae el libro con su año de publicación, su sinopsis, sus copias y cada préstamo con el usuario, la fecha de préstamo, la de devolución y el estado (Vigente o Vencido).
4. **Usuarios (GraphQL):** en el menú, **Usuarios**. Arriba, el resumen (15 usuarios, 31 libros prestados y los vencidos del día); debajo, cada usuario con sus libros, autor, ISBN y fechas. Dos usuarios no tienen préstamos y lo indican.
5. **Errores:** elige **Error del servidor (500)** en el selector y entra a **Libros**. Aparece "Error del servidor" con **Reintentar**. Vuelve a **Normal**, pulsa **Reintentar** y los datos llegan sin salir de la página. Con **Sin conexión** el aviso cambia, y con **Sin respuesta**, a los 15 s aparece "Tiempo agotado".
6. **No encontrado y 404:** abre `/libros/999` (inexistente según la API) y `/libros/abc` (id inválido: no hace ninguna petición); ambos muestran "Libro no encontrado", sin Reintentar. `/libros?genero=terror` informa que el género no existe y `/cualquier-cosa` muestra "Página no encontrada".
7. **Tema:** pulsa **Modo oscuro** en el encabezado. La elección se mantiene al recargar.

## Qué incluye y dónde verlo

| Requisito | Qué incluye | Dónde verlo |
| --- | --- | --- |
| Usuarios con sus libros en préstamo | Nombre del usuario; título, autor e ISBN de cada libro; fecha de préstamo, de devolución y estado | [Funcionalidades](docs/funcionalidades.md#usuarios-y-préstamos) · [`Usuarios.jsx`](src/pages/Usuarios.jsx), [`TarjetaUsuario.jsx`](src/components/usuarios/TarjetaUsuario.jsx) |
| Libros por género, máximo 10 | Filtro por género en la URL; el límite se aplica en la API REST (`limite`, por defecto y máximo 10) y la página indica "Mostrando 10 de N" | [Funcionalidades](docs/funcionalidades.md#libros-por-género) · [`Libros.jsx`](src/pages/Libros.jsx), [`handlers.js`](src/mocks/handlers.js) |
| Copias y prestatarios de cada libro | Copias prestadas y disponibles (calculadas desde los préstamos), título, autor, ISBN y usuarios que lo tienen | [`TarjetaLibro.jsx`](src/components/libros/TarjetaLibro.jsx), [`Libro.jsx`](src/pages/Libro.jsx) |
| React y Tailwind CSS | React 19 con React Router y Tailwind CSS 4, tema claro y oscuro, diseño adaptable | [`index.css`](src/index.css), [`Layout.jsx`](src/components/Layout.jsx) |
| Backend simulado por REST y GraphQL | MSW con manejadores REST y un esquema GraphQL real; Apollo Client para GraphQL y un cliente HTTP propio para REST | [API simulada](docs/api-simulada.md) · [REST frente a GraphQL](docs/rest-vs-graphql.md) |
| Jest, React Testing Library y MSW | 356 pruebas en 42 archivos, con los manejadores reales de la API | [Pruebas](docs/pruebas.md) |
| Cobertura unitaria mayor a 70 % | 99,27 % statements · 97,27 % branches · 99,08 % functions · 99,59 % lines | [Pruebas](docs/pruebas.md#cobertura-unitaria) |
| Cobertura E2E mayor a 50 % | 22 pruebas de Cypress en 7 archivos: 88,78 % statements · 74,81 % branches · 93,21 % functions · 91,07 % lines | [Pruebas](docs/pruebas.md#cobertura-e2e) |
| Sin login | Solo listados y detalles | [Alcance](#alcance) |

## Alcance

- **Solo consulta:** no hay cuentas, inicio de sesión ni formularios. No se crean, editan ni borran libros, usuarios o préstamos.
- **Datos simulados:** la API responde desde el navegador. Los títulos, autores, años y sinopsis corresponden a obras reales; los **ISBN son ficticios** (generados para esta biblioteca, con dígito verificador válido) y los **usuarios son ficticios**. Detalle en [API simulada](docs/api-simulada.md#datos).
- **Préstamos actuales:** todos los préstamos son de libros que el usuario aún tiene. Sus fechas se calculan desde el día de hoy, así que siempre hay préstamos vigentes y vencidos.

## Stack

| Herramienta | Versión | Uso |
| --- | --- | --- |
| React | 19.3 | Interfaz |
| React Router | 8.5 (paquete `react-router`) | Rutas con `BrowserRouter` y páginas de carga diferida |
| Vite | 8.4 | Servidor de desarrollo y compilación |
| Tailwind CSS | 4.3 (con `@tailwindcss/vite`) | Estilos y tema claro u oscuro |
| MSW | 2.15 | API REST y GraphQL simuladas en el navegador y en las pruebas |
| Apollo Client | 4.3 (con `graphql` 16.15 y `rxjs` 7.8) | Consultas GraphQL |
| Jest | 30.5 (con `babel-jest` y `jest-fixed-jsdom`) | Pruebas unitarias e integradas, temporizadores falsos y cobertura |
| React Testing Library | 16.3 (con `user-event` 14.6 y `jest-dom` 8.0) | Pruebas de la interfaz desde la perspectiva del usuario |
| Cypress | 15.21 (con `@testing-library/cypress` 10.1) | Pruebas end-to-end en un navegador real contra el build |
| vite-plugin-istanbul, nyc | 9.0 y 18.0 | Cobertura de las pruebas end-to-end |
| ESLint | 10.16 (con `eslint-plugin-cypress` 7.2) | Revisión del código, con reglas por entorno |
| GitHub Actions | — | Integración continua: lint, Jest con cobertura y Cypress con cobertura |
| gh-pages | 6.3 | Publicación de `dist` en la rama `gh-pages` |

## Requisitos y comandos

El proyecto usa **Node 24**, fijado en [`.nvmrc`](.nvmrc) (`nvm use`), la misma versión que usa la integración continua. La versión mínima sale de los `engines` de las dependencias: React Router 8.5 pide `>=22.22.0`, Vite 8.4 `^20.19.0 || >=22.12.0` y ESLint 10.16 `^20.19.0 || ^22.13.0 || >=24`. En resumen: **Node 22.22 o superior dentro de la serie 22, o Node 24 en adelante**.

```bash
npm install           # instala las dependencias
npm run dev           # servidor de desarrollo (base "/")
npm run lint          # revisión del código con ESLint
npm test              # ejecuta las 356 pruebas de Jest
npm run test:coverage # pruebas con reporte de cobertura (coverage/); falla bajo el umbral
npm run test:e2e      # build instrumentado, vite preview y las 22 pruebas de Cypress, con reporte de cobertura E2E (coverage-e2e/); falla bajo 50 %
npm run cypress:open  # build instrumentado y panel interactivo de Cypress
npm run build         # compilación en dist/ (base "/Lectura_para_todos_EFT_Alonso_Basualdo/")
npm run preview       # sirve dist/ con la misma base que GitHub Pages
npm run deploy        # compila y publica dist/ en la rama gh-pages
```

## Estructura

```
src/
  main.jsx      punto de entrada: solo llama a arrancar()
  arranque.js   inicia la API simulada y monta la aplicación o el aviso de MSW no disponible
  Raiz.jsx      aplicación con su enrutador, o el aviso
  App.jsx       monta las rutas de la aplicación
  config/       nombre del sitio, límite por género y tiempo límite (api.js), catálogo de mensajes, entorno
  mocks/        datos.js (solo datos), esquema y resolutores GraphQL, manejadores REST y GraphQL, simulación de red
  services/     cliente HTTP, cliente Apollo, consultas GraphQL, recursos REST, tiempo límite y reloj
  hooks/        useConsulta (REST), useConsultaGraphql, useGeneros, useLibrosDelGenero, useDetalleLibro, useUsuarios, useVolver
  routes/       AppRoutes.jsx
  pages/        Inicio, Libros, Libro, Usuarios, NoEncontrado
  components/   comunes (Layout, EstadoConsulta, Aviso…), libros/, libro/, usuarios/ y prestamos/
  utils/        funciones puras: préstamos, fechas, ISBN, validación, errores, formato, tema, almacenamiento…
  styles/       clases de Tailwind compartidas
  test/         setup de Jest, servidor MSW compartido y utilidades de las pruebas
cypress/
  e2e/          pruebas end-to-end por flujo
  support/      consultas de Testing Library, utilidades compartidas y envío de la cobertura E2E
  cobertura.js  tarea de Node que acumula la cobertura E2E
scripts/        e2e.js: sirve el build con vite preview, ejecuta Cypress y genera el reporte de cobertura
docs/           documentación técnica
.github/
  workflows/    ci.yml: integración continua
```

## Documentación

- [Funcionalidades](docs/funcionalidades.md): cada página, qué muestra y cómo comprobarlo.
- [API simulada](docs/api-simulada.md): endpoints REST, esquema y consultas GraphQL, errores, modos de simulación y datos.
- [REST frente a GraphQL](docs/rest-vs-graphql.md): qué se consume por cada API y por qué.
- [Decisiones técnicas](docs/decisiones-tecnicas.md): capa de datos, interfaz, accesibilidad, pruebas e integración continua.
- [Pruebas](docs/pruebas.md): estrategia, herramientas, cobertura unitaria y E2E, y cómo ejecutarlas.
- [Diagramas](docs/diagramas.md): arquitectura, flujos, pruebas e integración continua en Mermaid.
