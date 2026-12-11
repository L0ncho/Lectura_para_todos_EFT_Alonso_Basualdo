// Configuración común de las APIs REST y GraphQL

// Máximo de libros que entrega la API REST por género (GET /api/libros?genero=...&limite=...).
// Es también el límite por defecto cuando la petición no lo indica
export const LIMITE_LIBROS_POR_GENERO = 10

// Tiempo máximo de cada petición, incluida la lectura del cuerpo. Supera con holgura la
// "respuesta lenta" (4 s) del selector de simulación, que no debe agotarlo
export const TIEMPO_LIMITE_MS = 15000
