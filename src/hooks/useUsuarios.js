import { useConsultaGraphql } from './useConsultaGraphql.js'
import { USUARIOS_CON_PRESTAMOS } from '../services/consultas.js'

// Usuarios con los libros que tienen en préstamo (GraphQL): { datos, cargando, error, reintentar }
export function useUsuarios() {
  return useConsultaGraphql(USUARIOS_CON_PRESTAMOS, { campo: 'usuarios' })
}
