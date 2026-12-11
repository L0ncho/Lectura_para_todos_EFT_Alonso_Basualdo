# Funcionalidades

Qué muestra cada página, de dónde salen sus datos y cómo comprobarlo. En pantallas desde 1024 px las páginas se reparten en dos columnas; en pantallas angostas todo queda en una sola columna.

## Inicio

Ruta `/`. Bienvenida y dos accesos: **Libros por género** y **Usuarios y préstamos**. No consulta la API.

## Libros por género

Ruta `/libros?genero=…` · Datos por REST · [`Libros.jsx`](../src/pages/Libros.jsx)

- **Filtro:** a la izquierda (arriba en pantallas angostas), cada género con su cantidad de libros, por ejemplo "Fantasía (13)". Es un grupo de botones de radio: una sola parada de Tab y flechas para cambiar de opción.
- **El género vive en la URL** (`?genero=novela`): se puede compartir, se mantiene al recargar y cambiar de género no agrega entradas al historial. Sin género en la URL se muestra el primero de la lista.
- **Máximo 10 libros por género:** la API REST aplica el límite y entrega también el total del género. La página lo indica con "Mostrando 10 de 13 libros"; si el género tiene 10 o menos, muestra solo el total ("9 libros"). Los libros van ordenados por título, así que en Fantasía quedan fuera "La princesa prometida", "Stardust" y "Un mago de Terramar".
- **Cada tarjeta** muestra título, autor, ISBN con guiones, copias prestadas, copias disponibles sobre el total, el aviso "Sin copias disponibles" cuando corresponde, los nombres de quienes lo tienen en préstamo (o "Nadie lo tiene prestado ahora.") y el enlace **Ver préstamos**.
- **Género inexistente** (`?genero=terror`): aviso "No encontrado" con el mensaje de la API y el enlace "Ver los géneros disponibles", sin Reintentar.
- Los géneros y los libros se piden en paralelo cuando el género viene en la URL.

## Detalle del libro

Ruta `/libros/:id` · Datos por GraphQL · [`Libro.jsx`](../src/pages/Libro.jsx)

- **Ficha** (izquierda): autor, año de publicación, ISBN, género (enlace al filtro de ese género) y las copias en total, prestadas y disponibles.
- **Sinopsis** (derecha): resumen breve del libro.
- **Préstamos actuales:** tabla con el usuario, la fecha de préstamo, la fecha de devolución y el estado. El estado es **Vigente** hasta el día de la devolución inclusive y **Vencido** después; se lee como texto, no solo por el color.
- **Volver:** regresa a la página anterior del sitio (por ejemplo, al género desde el que se abrió). Si se entró directo, lleva a los libros.
- **Libro inexistente** (`/libros/999`) o **id inválido** (`/libros/abc`): "Libro no encontrado", sin Reintentar. Con un id inválido no se hace ninguna petición.

## Usuarios y préstamos

Ruta `/usuarios` · Datos por GraphQL · [`Usuarios.jsx`](../src/pages/Usuarios.jsx)

- **Resumen:** cantidad de usuarios, libros prestados y préstamos vencidos a la fecha.
- **Cada usuario**, ordenado por nombre, con la cantidad de libros que tiene y una tabla con el título (enlace al detalle del libro), autor, ISBN, fecha de préstamo, fecha de devolución y estado. Un usuario sin préstamos muestra "Sin libros en préstamo".

## Estados de cada consulta

Todas las páginas con datos usan el mismo componente, [`EstadoConsulta`](../src/components/EstadoConsulta.jsx):

| Estado | Qué ve el usuario |
| --- | --- |
| Cargando | "Cargando libros…" (o el texto de la página), anunciado a lectores de pantalla |
| Error del servidor | "Error del servidor", el mensaje, **Reintentar** y un enlace de salida |
| Sin conexión | "Sin conexión", **Reintentar** y un enlace de salida |
| Tiempo agotado (15 s) | "Tiempo agotado", **Reintentar** y un enlace de salida |
| Datos incompletos | "Datos incompletos" cuando la respuesta no tiene la forma esperada, **Reintentar** y un enlace de salida |
| No encontrado | "No encontrado" y un enlace de salida, sin Reintentar |
| Lista vacía | Un aviso que lo explica |

## Selector de simulación

En el pie de página, "Simulación de la API" cambia cómo responde la API simulada desde la siguiente petición, sin recargar: **Normal**, **Error del servidor (500)**, **Sin conexión**, **Respuesta lenta (4 s)** y **Sin respuesta**. La elección dura mientras la pestaña esté abierta (`sessionStorage`).

## Tema claro y oscuro

El botón del encabezado cambia entre azul tinta sobre fondo claro y ámbar sobre fondo azul noche. Sin una elección guardada se sigue la preferencia del sistema. La elección se guarda en el navegador y se aplica antes del primer pintado, sin destello. Todos los pares de texto y fondo superan un contraste de 4,5:1.

## Publicación en GitHub Pages

- El build usa la base `/Lectura_para_todos_EFT_Alonso_Basualdo/` y copia `index.html` como `404.html`, así una ruta interna recargada (por ejemplo, `/libros/3`) carga igual.
- El Service Worker de MSW se registra con la misma base y queda activo también en el sitio publicado.
- Si el navegador no permite Service Workers (por ejemplo, la ventana privada de Firefox), se muestra un aviso que explica la causa y qué hacer, en lugar de una aplicación con todas las consultas fallando.
