# Diagramas

Diagramas en Mermaid; GitHub los muestra como imagen.

## Arquitectura

```mermaid
flowchart TB
  subgraph Navegador
    subgraph Interfaz["Interfaz (React)"]
      Paginas["Páginas: Inicio, Libros,<br/>Libro, Usuarios, NoEncontrado"]
      Componentes["Componentes compartidos<br/>(EstadoConsulta, Aviso, tarjetas, tablas…)"]
    end
    subgraph Hooks
      REST["useConsulta<br/>useGeneros · useLibrosDelGenero"]
      GQL["useConsultaGraphql<br/>useDetalleLibro · useUsuarios"]
    end
    subgraph Servicios
      HTTP["clienteHttp<br/>tiempo límite · cancelación · validación"]
      Apollo["clienteApollo<br/>tiempo límite · validación por operación"]
    end
    Utils["utils: préstamos, validación,<br/>errores, fechas, ISBN"]
    SW["Service Worker (MSW)"]
    subgraph Mock["API simulada"]
      Manejadores["Manejadores REST y GraphQL"]
      Esquema["Esquema y resolutores GraphQL"]
      Datos[("datos.js")]
    end
  end

  Paginas --> Componentes
  Paginas --> REST & GQL
  REST --> HTTP
  GQL --> Apollo
  HTTP -- "GET /api/generos<br/>GET /api/libros?genero=&limite=10" --> SW
  Apollo -- "POST /graphql" --> SW
  SW --> Manejadores
  Manejadores --> Esquema
  Manejadores & Esquema --> Datos
  HTTP & Apollo & Manejadores --> Utils
```

## Flujo del usuario

```mermaid
flowchart LR
  Inicio -- "Ver libros por género" --> Libros["Libros por género<br/>(REST, género en la URL)"]
  Inicio -- "Ver usuarios y préstamos" --> Usuarios["Usuarios y préstamos<br/>(GraphQL)"]
  Libros -- "elegir género" --> Libros
  Libros -- "Ver préstamos" --> Libro["Detalle del libro<br/>(GraphQL)"]
  Usuarios -- "título del libro" --> Libro
  Libro -- "género" --> Libros
  Libro -- "Volver" --> Libros
```

## Flujo de una consulta

```mermaid
flowchart TD
  A["La página pide los datos<br/>(useConsulta o useConsultaGraphql)"] --> B["Se muestra «Cargando…»"]
  B --> C{"¿Qué pasó?"}
  C -- "Respuesta válida" --> D["Se muestran los datos"]
  C -- "Respuesta con forma inválida" --> E["Datos incompletos + Reintentar"]
  C -- "Error 500" --> F["Error del servidor + Reintentar"]
  C -- "Sin conexión" --> G["Sin conexión + Reintentar"]
  C -- "15 s sin respuesta" --> H["Tiempo agotado + Reintentar"]
  C -- "404 o NOT_FOUND" --> I["No encontrado + enlace de salida"]
  C -- "Se sale de la página" --> J["Se cancela sin mostrar error"]
  E & F & G & H -- "Reintentar" --> B
```

## Datos de un préstamo

```mermaid
flowchart LR
  P["Préstamo en datos.js<br/>prestadoHaceDias · plazoDias"] --> F["fechasDelPrestamo(hoy)"]
  F --> FP["fechaPrestamo =<br/>hoy − prestadoHaceDias"]
  F --> FD["fechaDevolucion =<br/>fechaPrestamo + plazoDias"]
  FD --> E{"¿fechaDevolucion < hoy?"}
  E -- "Sí" --> V["Vencido"]
  E -- "No" --> G["Vigente"]
  L["Libro: copias"] --> C["copiasDelLibro"]
  P --> C
  C --> CD["disponibles = copias − préstamos del libro"]
```

## Arquitectura de pruebas

```mermaid
flowchart TB
  subgraph Jest["Jest (jsdom)"]
    U["Utilidades y datos"]
    M["Manejadores de la API"]
    S["Clientes HTTP y Apollo"]
    H["Hooks (renderHook)"]
    P["Componentes y páginas<br/>(React Testing Library)"]
  end
  subgraph Cypress["Cypress (navegador real)"]
    E2E["Flujos completos<br/>sobre el build instrumentado"]
  end
  MSWN["MSW en Node<br/>(msw/node)"]
  MSWB["MSW en el navegador<br/>(Service Worker)"]
  Handlers[("Manejadores reales<br/>handlers.js")]

  M & S & H & P --> MSWN
  E2E --> MSWB
  MSWN --> Handlers
  MSWB --> Handlers
  Jest --> CovJ["coverage/<br/>umbral 90 % (80 % branches)"]
  Cypress --> CovE["coverage-e2e/<br/>mínimo 50 %"]
```

## Integración continua

```mermaid
flowchart LR
  Push["Push (cualquier rama salvo gh-pages)<br/>o pull request a main"] --> Lint["Lint<br/>npm run lint"]
  Push --> Jest["Jest con cobertura<br/>npm run test:coverage"]
  Push --> E2E["Cypress con cobertura<br/>npm run test:e2e"]
  Jest --> A1[["cobertura-unitarias"]]
  E2E --> A2[["cobertura-e2e"]]
  E2E -. "si falla" .-> A3[["capturas-cypress"]]
```
