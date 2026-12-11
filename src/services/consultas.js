import { gql } from '@apollo/client'
import { convertirEntero } from '../utils/ids.js'

// Consultas GraphQL de la aplicación. Se piden solo los campos que usa cada página. Cada operación
// tiene su validador en services/clienteApollo.js, que rechaza las que no lo tienen

// Un libro con su año de publicación, su sinopsis, sus copias y los préstamos actuales, con el
// usuario y las fechas de cada uno. La sinopsis solo se pide aquí: el listado no la necesita
export const DETALLE_LIBRO = gql`
  query DetalleLibro($id: ID!) {
    libro(id: $id) {
      id
      titulo
      autor
      isbn
      anioPublicacion
      sinopsis
      genero {
        id
        nombre
      }
      copiasTotales
      copiasPrestadas
      copiasDisponibles
      prestamos {
        id
        fechaPrestamo
        fechaDevolucion
        usuario {
          id
          nombre
        }
      }
    }
  }
`

// Todos los usuarios, por nombre, con los libros que tienen en préstamo y sus fechas
export const USUARIOS_CON_PRESTAMOS = gql`
  query UsuariosConPrestamos {
    usuarios {
      id
      nombre
      prestamos {
        id
        fechaPrestamo
        fechaDevolucion
        libro {
          id
          titulo
          autor
          isbn
        }
      }
    }
  }
`

// Variables de DETALLE_LIBRO a partir del id de la URL, o null si el id no es válido (entonces no
// se consulta). El id va normalizado: "7" y "007" son el mismo libro
export function variablesDetalleLibro(libroId) {
  const id = convertirEntero(libroId)
  return id === null ? null : { id: String(id) }
}
