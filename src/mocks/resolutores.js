import { generos, libros, prestamos, usuarios } from './datos.js'
import { MENSAJES } from '../config/mensajes.js'
import { ahora } from '../services/reloj.js'
import { fechaIso } from '../utils/fechas.js'
import { convertirEntero } from '../utils/ids.js'
import {
  copiasDelLibro,
  fechasDelPrestamo,
  ordenarPor,
  prestamosDelLibro,
  prestamosDelUsuario,
} from '../utils/prestamos.js'

// Resolutores de la API GraphQL: arman cada tipo del esquema (mocks/esquema.js) desde los datos.
// Las relaciones (préstamos, libro, usuario) son funciones: graphql-js las llama solo si la
// consulta pide ese campo, así un libro puede llevar a sus préstamos y estos de vuelta a su libro
// sin armar todo de antemano

function resolverLibro(libro, hoy) {
  return {
    id: libro.id,
    titulo: libro.titulo,
    autor: libro.autor,
    isbn: libro.isbn,
    anioPublicacion: libro.anioPublicacion,
    sinopsis: libro.sinopsis,
    ...copiasDelLibro(libro, prestamos),
    genero: () => generos.find((genero) => genero.id === libro.generoId),
    prestamos: () => prestamosDelLibro(prestamos, libro.id).map((prestamo) => resolverPrestamo(prestamo, hoy)),
  }
}

function resolverUsuario(usuario, hoy) {
  return {
    id: usuario.id,
    nombre: usuario.nombre,
    prestamos: () =>
      prestamosDelUsuario(prestamos, usuario.id).map((prestamo) => resolverPrestamo(prestamo, hoy)),
  }
}

function resolverPrestamo(prestamo, hoy) {
  return {
    id: prestamo.id,
    ...fechasDelPrestamo(prestamo, hoy),
    libro: () => resolverLibro(libros.find((libro) => libro.id === prestamo.libroId), hoy),
    usuario: () => resolverUsuario(usuarios.find((usuario) => usuario.id === prestamo.usuarioId), hoy),
  }
}

// Si el id de libro recibido como texto existe en los datos
export function existeLibro(idTexto) {
  const id = convertirEntero(idTexto)
  return libros.some((libro) => libro.id === id)
}

// Resolutores de la raíz (los campos de Query). GraphQLError llega desde handlers.js, que carga
// graphql de forma diferida
export function crearRaiz(GraphQLError) {
  return {
    libro({ id: idTexto }) {
      const id = convertirEntero(idTexto)
      if (id === null) {
        throw new GraphQLError(MENSAJES.libroIdInvalido(idTexto), { extensions: { code: 'BAD_USER_INPUT' } })
      }

      const libro = libros.find((item) => item.id === id)
      if (!libro) {
        throw new GraphQLError(MENSAJES.libroInexistente(idTexto), { extensions: { code: 'NOT_FOUND' } })
      }

      return resolverLibro(libro, fechaIso(ahora()))
    },

    usuarios() {
      const hoy = fechaIso(ahora())
      return ordenarPor(usuarios, 'nombre').map((usuario) => resolverUsuario(usuario, hoy))
    },
  }
}
