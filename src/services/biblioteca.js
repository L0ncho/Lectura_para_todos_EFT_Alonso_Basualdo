import { LIMITE_LIBROS_POR_GENERO } from '../config/api.js'
import { validarGeneros, validarLibrosDelGenero } from '../utils/validacion.js'

// Recursos de la API REST: cada ruta junto con su validador, definidos en un solo lugar. Los usa
// useConsulta, así ninguna ruta se pide sin validar la respuesta

// Géneros con la cantidad de libros de cada uno
export const RECURSO_GENEROS = { ruta: '/generos', validar: validarGeneros }

// Libros de un género (como máximo LIMITE_LIBROS_POR_GENERO) con sus copias y quiénes los tienen.
// Sin género no hay consulta (null)
export function recursoLibrosDelGenero(generoId) {
  if (typeof generoId !== 'string' || generoId === '') return null
  const parametros = new URLSearchParams({ genero: generoId, limite: String(LIMITE_LIBROS_POR_GENERO) })
  return { ruta: `/libros?${parametros}`, validar: validarLibrosDelGenero }
}
