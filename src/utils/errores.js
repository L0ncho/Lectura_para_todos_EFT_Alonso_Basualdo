import { MENSAJES } from '../config/mensajes.js'

// Normalización de los errores de las APIs REST y GraphQL a { tipo, estado, mensaje }, la forma
// única que reciben las páginas. Los textos salen del catálogo config/mensajes.js
export const TIPOS_ERROR = {
  red: 'red',
  noEncontrado: 'no-encontrado',
  servidor: 'servidor',
  tiempoAgotado: 'tiempo-agotado',
  datosIncompletos: 'datos-incompletos',
  cancelado: 'cancelado',
  desconocido: 'desconocido',
}

// Título corto que se muestra sobre el mensaje de cada tipo de error
const TITULOS = {
  [TIPOS_ERROR.red]: 'Sin conexión',
  [TIPOS_ERROR.noEncontrado]: 'No encontrado',
  [TIPOS_ERROR.servidor]: 'Error del servidor',
  [TIPOS_ERROR.tiempoAgotado]: 'Tiempo agotado',
  [TIPOS_ERROR.datosIncompletos]: 'Datos incompletos',
  [TIPOS_ERROR.desconocido]: 'Error inesperado',
}

// Marcas propias de los clientes REST y Apollo. Son instancias de Error: Apollo 4 deja pasar
// tal cual un Error lanzado en la cadena de enlaces, pero envuelve cualquier otro valor, y
// entonces normalizarError no reconocería la marca
export function crearErrorTiempoAgotado() {
  return Object.assign(new Error(MENSAJES.tiempoAgotado), { tiempoAgotado: true })
}

export function crearErrorDatosIncompletos(causa) {
  return Object.assign(new Error(MENSAJES.datosIncompletos, { cause: causa }), {
    datosIncompletos: true,
  })
}

const tiposValidos = new Set(Object.values(TIPOS_ERROR))

function crear(tipo, estado, mensaje) {
  return { tipo, estado, mensaje }
}

function esNormalizado(error) {
  return typeof error === 'object' && error !== null && tiposValidos.has(error.tipo)
}

function mensajeOPorDefecto(mensaje, porDefecto) {
  return typeof mensaje === 'string' && mensaje.trim() !== '' ? mensaje : porDefecto
}

// Códigos de extensions.code de la API GraphQL y el tipo en que se traducen. Un id de libro
// inválido (BAD_USER_INPUT) se trata como inexistente: reintentar no lo arregla
const TIPO_POR_CODIGO_GRAPHQL = {
  NOT_FOUND: TIPOS_ERROR.noEncontrado,
  BAD_USER_INPUT: TIPOS_ERROR.noEncontrado,
  INTERNAL_SERVER_ERROR: TIPOS_ERROR.servidor,
}

// Errores de Apollo Client 4. Se reconocen por name, sin importar Apollo: este archivo lo usa
// también el cliente REST, que no debe cargar Apollo
function esErrorApollo(error, nombre) {
  return typeof error === 'object' && error !== null && error.name === nombre
}

// Primer mensaje del arreglo errors de un cuerpo GraphQL en texto (de un ServerError)
function mensajeCuerpoGraphql(texto) {
  try {
    const mensaje = JSON.parse(texto)?.errors?.[0]?.message
    return typeof mensaje === 'string' ? mensaje : undefined
  } catch {
    return undefined
  }
}

// CombinedGraphQLErrors: errores en el arreglo errors de la respuesta. Manda el primer error con
// extensions.code; un código no previsto queda como "desconocido"
function normalizarErroresGraphql(errores) {
  const conCodigo = errores.find((item) => typeof item?.extensions?.code === 'string')
  const tipo = TIPO_POR_CODIGO_GRAPHQL[conCodigo?.extensions.code]

  if (tipo === TIPOS_ERROR.noEncontrado) {
    return crear(tipo, null, mensajeOPorDefecto(conCodigo.message, MENSAJES.noEncontrado))
  }
  if (tipo === TIPOS_ERROR.servidor) {
    return crear(tipo, null, mensajeOPorDefecto(conCodigo.message, MENSAJES.servidor))
  }
  return crear(TIPOS_ERROR.desconocido, null, MENSAJES.desconocido)
}

// Respuesta HTTP no exitosa. Si el servidor envió un mensaje, se usa ese
function normalizarEstadoHttp(estado, mensaje) {
  if (estado === 404) {
    return crear(TIPOS_ERROR.noEncontrado, estado, mensajeOPorDefecto(mensaje, MENSAJES.noEncontrado))
  }
  if (estado >= 500) {
    return crear(TIPOS_ERROR.servidor, estado, mensajeOPorDefecto(mensaje, MENSAJES.servidor))
  }
  return crear(TIPOS_ERROR.desconocido, estado, mensajeOPorDefecto(mensaje, MENSAJES.desconocido))
}

// Acepta:
// - un error ya normalizado (se devuelve igual)
// - errores marcados tiempoAgotado o datosIncompletos (las funciones crearError... de arriba)
// - un AbortError (cancelación)
// - { red: true }: los clientes lo usan solo cuando fetch rechaza (falla de red)
// - { estado, mensaje }: respuesta HTTP no exitosa del cliente REST
// - errores de Apollo 4: CombinedGraphQLErrors (según extensions.code), ServerError (según su
//   código HTTP, igual que REST) y ServerParseError (cuerpo ilegible: datos incompletos)
// Cualquier otro error, incluido uno de programación, queda como "desconocido": no se le pide al
// usuario que revise su conexión por un error que no es de red
export function normalizarError(error) {
  if (esNormalizado(error)) return error

  // Antes que AbortError: el tiempo agotado aborta la petición, pero nunca es una cancelación
  if (error?.tiempoAgotado === true) {
    return crear(TIPOS_ERROR.tiempoAgotado, null, MENSAJES.tiempoAgotado)
  }
  if (error?.datosIncompletos === true) {
    return crear(TIPOS_ERROR.datosIncompletos, null, MENSAJES.datosIncompletos)
  }
  if (error?.name === 'AbortError') {
    return crear(TIPOS_ERROR.cancelado, null, MENSAJES.cancelado)
  }
  if (error?.red === true) {
    return crear(TIPOS_ERROR.red, null, MENSAJES.red)
  }
  if (esErrorApollo(error, 'CombinedGraphQLErrors') && Array.isArray(error.errors)) {
    return normalizarErroresGraphql(error.errors)
  }
  if (esErrorApollo(error, 'ServerError') && Number.isInteger(error.statusCode)) {
    return normalizarEstadoHttp(error.statusCode, mensajeCuerpoGraphql(error.bodyText))
  }
  if (esErrorApollo(error, 'ServerParseError')) {
    return crear(TIPOS_ERROR.datosIncompletos, null, MENSAJES.datosIncompletos)
  }
  if (Number.isInteger(error?.estado)) {
    return normalizarEstadoHttp(error.estado, error.mensaje)
  }
  return crear(TIPOS_ERROR.desconocido, null, MENSAJES.desconocido)
}

// Un id inválido en la URL no genera petición, pero se informa igual que un recurso inexistente
export function errorIdInvalido(mensaje) {
  return crear(TIPOS_ERROR.noEncontrado, null, mensaje)
}

export function tituloError(tipo) {
  return TITULOS[tipo] ?? TITULOS[TIPOS_ERROR.desconocido]
}
