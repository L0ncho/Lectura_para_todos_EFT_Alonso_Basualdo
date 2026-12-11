import { useConsulta } from './useConsulta.js'
import { recursoLibrosDelGenero } from '../services/biblioteca.js'

// Libros de un género (máximo 10) con el total del género: { datos, cargando, error, reintentar }.
// datos es { genero, total, libros }. Sin género no hay consulta
export function useLibrosDelGenero(generoId) {
  return useConsulta(recursoLibrosDelGenero(generoId))
}
