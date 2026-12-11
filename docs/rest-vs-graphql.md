# REST frente a GraphQL

## Comparación general

| Aspecto | REST | GraphQL |
| --- | --- | --- |
| Endpoints | Uno por recurso (`/api/generos`, `/api/libros`) | Uno solo (`/graphql`) |
| Forma de la respuesta | La define el servidor | La define la consulta: solo los campos pedidos |
| Datos relacionados | Varias peticiones o un endpoint a medida | Una consulta con los datos anidados |
| Parámetros | En la URL (`?genero=novela&limite=10`) | Variables (`$id`) y argumentos en los campos |
| Errores | Código HTTP (400, 404, 500) | Arreglo `errors` con `path` y `extensions.code`, a menudo con HTTP 200 |

## Aplicado a la biblioteca

### Libros por género, por REST

El listado es una colección con forma fija y un filtro: los libros de un género, siempre con los mismos campos (título, autor, ISBN, copias y quiénes lo tienen). REST encaja bien:

- **El filtro y el límite van en la URL:** `GET /api/libros?genero=fantasia&limite=10`. El servidor aplica el máximo de 10 y entrega también el total del género.
- **La respuesta ya trae lo que la tarjeta necesita**, incluidas las copias calculadas y los nombres de quienes tienen el libro, sin una segunda petición por libro.
- La sinopsis y las fechas de los préstamos no viajan en el listado: no se muestran ahí.

### Detalle del libro y usuarios, por GraphQL

Las otras dos páginas recorren **relaciones**: un libro con sus préstamos y el usuario de cada uno; un usuario con sus préstamos y el libro de cada uno.

- **Una sola petición por página:** `DetalleLibro` trae el libro, su género, sus copias y cada préstamo con su usuario. En REST serían varios endpoints (libro, préstamos del libro, usuarios) o uno hecho a medida.
- **Solo los campos que usa cada página:** la consulta de usuarios pide del libro solo título, autor e ISBN; el detalle pide además el año, la sinopsis y las copias. El esquema es el mismo.
- **El mismo grafo leído desde dos lados:** `Libro.prestamos.usuario` y `Usuario.prestamos.libro` usan los mismos resolutores; en REST habría que mantener dos respuestas distintas.

## Diferencias reales encontradas

### Errores

- **REST:** un género inexistente es un `404` con `{ mensaje }`, y un parámetro inválido, un `400`.
- **GraphQL:** un libro inexistente responde `libro: null` con un error `NOT_FOUND`, y un id inválido, con `BAD_USER_INPUT`. Apollo 4 entrega un `500` cuyo cuerpo trae `errors` como `CombinedGraphQLErrors` (no como `ServerError`), así que el tipo se decide por `extensions.code`.
- [`utils/errores.js`](../src/utils/errores.js) lleva los dos casos al mismo formato propio, `{ tipo, estado, mensaje }`, y la interfaz los muestra igual.

### Validación

- **REST:** cada ruta tiene su validador en un solo lugar ([`biblioteca.js`](../src/services/biblioteca.js)) y el cliente lo exige.
- **GraphQL:** un enlace de Apollo valida cada operación por su nombre antes de que el resultado entre a la caché, y **rechaza sin enviarla** una operación que no tenga validador ([`clienteApollo.js`](../src/services/clienteApollo.js)).

### Caché

- **REST:** el cliente HTTP no guarda caché: cada visita consulta al servidor.
- **GraphQL:** Apollo mantiene su caché normalizada por tipo e id (`Libro:7`, `Prestamo:12`), pero las consultas usan `network-only`: cada visita va al servidor, igual que REST. Así una falla elegida en el selector de simulación se ve siempre, también en una página ya visitada.

### Reintento

- **REST:** reintentar repite la petición y muestra la carga.
- **GraphQL:** reintentar llama a `refetch` y la página muestra la carga del mismo modo. Las dos APIs entregan a las páginas la misma forma: `{ datos, cargando, error, reintentar }`.
