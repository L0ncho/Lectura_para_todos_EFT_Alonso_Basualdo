import { skipToken, useQuery } from '@apollo/client/react'
import { derivarEstadoGraphql } from '../utils/consulta.js'

// Consulta GraphQL con la misma forma que useConsulta (REST): { datos, cargando, error, reintentar }.
// campo es el campo raíz cuyo valor se entrega como datos (libro, usuarios). Con variables null no
// se consulta. Apollo cancela la petición si la página se desmonta, y una cancelación no es un error
export function useConsultaGraphql(consulta, { campo, variables = {} }) {
  const resultado = useQuery(consulta, variables === null ? skipToken : { variables })

  function reintentar() {
    // El error de un reintento llega por resultado.error; aquí solo se evita el rechazo sin manejar
    resultado.refetch().catch(() => {})
  }

  return { ...derivarEstadoGraphql(resultado, campo), reintentar }
}
