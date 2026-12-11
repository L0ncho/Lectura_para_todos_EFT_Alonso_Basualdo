import { useConsulta } from './useConsulta.js'
import { RECURSO_GENEROS } from '../services/biblioteca.js'

// Géneros con la cantidad de libros de cada uno: { datos, cargando, error, reintentar }
export function useGeneros() {
  return useConsulta(RECURSO_GENEROS)
}
