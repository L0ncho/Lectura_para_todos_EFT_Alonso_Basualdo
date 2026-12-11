import { normalizarError, TIPOS_ERROR } from './errores.js'

// Estado que muestran las páginas a partir de una consulta: { datos, cargando, error }.
// Funciones puras usadas por useConsulta (REST) y useConsultaGraphql, para que las dos APIs se
// vean igual en las páginas. Mientras se consulta no se muestran datos anteriores: al cambiar de
// género o reintentar, la página muestra el indicador de carga

// REST (useConsulta).
// - hayRuta: false cuando no se consulta (por ejemplo, sin género elegido)
// - terminada: si ya llegó la respuesta (o el error) de la consulta actual
// - resultado: { datos, error } de la última consulta terminada
export function derivarEstadoConsulta({ hayRuta, terminada, resultado }) {
  if (!hayRuta) return { datos: undefined, cargando: false, error: null }
  if (!terminada) return { datos: undefined, cargando: true, error: null }
  return { datos: resultado.datos, cargando: false, error: resultado.error }
}

// GraphQL, desde el resultado de useQuery. campo es el campo raíz de la consulta (libro,
// usuarios). Una cancelación no es un error
export function derivarEstadoGraphql({ data, loading, error }, campo) {
  const errorNormalizado = error ? normalizarError(error) : null
  return {
    datos: loading ? undefined : (data?.[campo] ?? undefined),
    cargando: loading,
    error: errorNormalizado?.tipo === TIPOS_ERROR.cancelado ? null : errorNormalizado,
  }
}
