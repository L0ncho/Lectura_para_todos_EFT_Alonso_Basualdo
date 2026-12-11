# API simulada

Las dos APIs las responde MSW (Mock Service Worker): en el navegador con un Service Worker y en las pruebas de Jest con `msw/node`, con **los mismos manejadores** ([`handlers.js`](../src/mocks/handlers.js)). Las rutas son relativas a la base del sitio, así que funcionan igual en desarrollo y en GitHub Pages.

## API REST

### `GET /api/generos`

Los géneros con la cantidad de libros de cada uno.

```json
[
  { "id": "fantasia", "nombre": "Fantasía", "totalLibros": 13 },
  { "id": "novela", "nombre": "Novela", "totalLibros": 9 }
]
```

### `GET /api/libros?genero={id}&limite={n}`

Los libros de un género, ordenados por título, con un **máximo de 10**.

| Parámetro | Obligatorio | Valores |
| --- | --- | --- |
| `genero` | Sí | id de un género (`fantasia`, `novela`…) |
| `limite` | No | Entero de 1 a 10. Por defecto, 10 |

`total` es la cantidad real de libros del género, para que la interfaz muestre "Mostrando 10 de 13". Las copias se calculan desde los préstamos y `usuariosConPrestamo` trae a quienes tienen el libro.

```json
{
  "genero": { "id": "fantasia", "nombre": "Fantasía" },
  "total": 13,
  "libros": [
    {
      "id": 11,
      "titulo": "Coraline",
      "autor": "Neil Gaiman",
      "isbn": "9789569990113",
      "copiasTotales": 1,
      "copiasPrestadas": 1,
      "copiasDisponibles": 0,
      "usuariosConPrestamo": [{ "id": 5, "nombre": "Fernanda Díaz" }]
    }
  ]
}
```

### Errores REST

Los errores responden `{ "mensaje": "…" }`. Los textos salen del catálogo [`config/mensajes.js`](../src/config/mensajes.js), el mismo que usa la interfaz.

| Caso | Código |
| --- | --- |
| Falta `genero` | 400 |
| `limite` no es un entero de 1 a 10 | 400 |
| El género no existe | 404 |
| Modo "Error del servidor (500)" | 500 |
| Modo "Sin conexión" | La petición falla como un corte de red |

Una petición inválida o un género inexistente responde su error **aunque esté activa una falla simulada**: la falla solo afecta a las peticiones válidas.

## API GraphQL

Un solo endpoint, `POST /graphql`. Las consultas se ejecutan de verdad con `graphql-js` contra el esquema ([`esquema.js`](../src/mocks/esquema.js)) y los resolutores ([`resolutores.js`](../src/mocks/resolutores.js)): se responden solo los campos pedidos, y los errores llevan `path` y `extensions.code`. El ejecutor se descarga recién con la primera consulta GraphQL.

### Esquema

```graphql
type Query {
  libro(id: ID!): Libro
  usuarios: [Usuario!]!
}

type Genero { id: ID!  nombre: String! }

type Libro {
  id: Int!
  titulo: String!
  autor: String!
  isbn: String!
  anioPublicacion: Int!
  sinopsis: String!
  genero: Genero!
  copiasTotales: Int!
  copiasPrestadas: Int!
  copiasDisponibles: Int!
  prestamos: [Prestamo!]!
}

type Usuario { id: Int!  nombre: String!  prestamos: [Prestamo!]! }

type Prestamo {
  id: Int!
  fechaPrestamo: String!     # AAAA-MM-DD
  fechaDevolucion: String!   # AAAA-MM-DD
  libro: Libro!
  usuario: Usuario!
}
```

### Consultas de la aplicación

Están en [`consultas.js`](../src/services/consultas.js). Cada una pide solo lo que usa su página:

- **`DetalleLibro($id)`:** el libro con su año, su sinopsis, su género, sus copias y cada préstamo con sus fechas y el usuario.
- **`UsuariosConPrestamos`:** todos los usuarios, por nombre, con cada préstamo, sus fechas y el libro (título, autor e ISBN).

### Errores GraphQL

| Caso | Respuesta |
| --- | --- |
| Id de libro inválido (`"abc"`) | `libro: null` con `BAD_USER_INPUT` |
| Libro inexistente | `libro: null` con `NOT_FOUND` |
| Modo "Error del servidor (500)" | 500 con `INTERNAL_SERVER_ERROR` |
| Modo "Sin conexión" | La petición falla como un corte de red |

Igual que en REST, un id inválido o inexistente responde su error aunque esté activa una falla simulada.

## Modos de simulación

El selector del pie guarda el modo en `sessionStorage` y los manejadores lo leen en cada petición ([`red.js`](../src/mocks/red.js)).

| Modo | Efecto |
| --- | --- |
| Normal | Responde tras una demora de 400 a 900 ms |
| Error del servidor (500) | Responde 500 |
| Sin conexión | La petición falla como un corte de red |
| Respuesta lenta (4 s) | Responde a los 4 s, dentro del tiempo límite de 15 s |
| Sin respuesta | No responde nunca: el cliente corta a los 15 s con "Tiempo agotado" |

En las pruebas de Jest la demora normal es 0 ms; la respuesta lenta y la falta de respuesta se prueban con temporizadores falsos.

## Datos

[`datos.js`](../src/mocks/datos.js) contiene solo datos; las reglas (copias, fechas, estados) están en [`utils/prestamos.js`](../src/utils/prestamos.js) y las comparten la API, la interfaz y las pruebas.

| Contenido | Cantidad |
| --- | --- |
| Géneros | 6: Fantasía (13 libros), Novela (9), Ciencia ficción (7), Policial (6), Poesía (5) e Infantil y juvenil (6) |
| Libros | 46, con 102 copias en total |
| Usuarios | 15 (2 sin préstamos) |
| Préstamos | 31, todos actuales; 7 vencidos y 1 que vence el día de hoy |

- **Libros:** títulos, autores, años de publicación (primera edición como libro en su idioma original) y sinopsis corresponden a obras reales. Las sinopsis son resúmenes breves escritos para esta biblioteca.
- **ISBN ficticios:** los ISBN-13 se generaron para esta biblioteca (prefijo `978-956-9990`) y tienen un dígito verificador válido, calculado con la regla del ISBN-13 ([`utils/isbn.js`](../src/utils/isbn.js), con su prueba). No corresponden a ediciones reales.
- **Usuarios ficticios:** los nombres son inventados.
- **Copias calculadas:** cada libro guarda solo su total de copias; las prestadas son sus préstamos y las disponibles, el total menos las prestadas. Así nunca quedan desalineadas.
- **Fechas relativas a hoy:** cada préstamo guarda hace cuántos días se prestó y su plazo (14 o 21 días). Las fechas se calculan desde el día de hoy, así siempre hay préstamos vigentes y vencidos sin importar cuándo se abra el sitio. Un préstamo vence cuando su fecha de devolución ya pasó; el mismo día de la devolución sigue vigente.
- [`datos.test.js`](../src/mocks/datos.test.js) comprueba la coherencia: ids únicos, ISBN válidos y no repetidos, ningún libro con más préstamos que copias, un usuario sin dos copias del mismo libro, al menos un género con más libros que el límite y la presencia de los casos que la interfaz debe mostrar (libros sin copias, libros sin préstamos, usuarios sin préstamos, préstamos vigentes y vencidos).
