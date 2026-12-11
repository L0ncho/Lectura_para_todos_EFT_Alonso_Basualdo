import { useConsultaGraphql } from './useConsultaGraphql.js'
import { MENSAJES } from '../config/mensajes.js'
import { DETALLE_LIBRO, variablesDetalleLibro } from '../services/consultas.js'
import { errorIdInvalido } from '../utils/errores.js'

// Un libro con sus copias y sus préstamos (GraphQL): { datos, cargando, error, reintentar }.
// Con un id inválido en la URL no hay petición: se informa como libro no encontrado
export function useDetalleLibro(libroId) {
  const variables = variablesDetalleLibro(libroId)
  const consulta = useConsultaGraphql(DETALLE_LIBRO, { campo: 'libro', variables })

  if (variables === null) {
    return {
      datos: undefined,
      cargando: false,
      error: errorIdInvalido(MENSAJES.libroIdInvalido(libroId)),
      // Reintentar no arregla un id inválido
      reintentar: () => {},
    }
  }
  return consulta
}
