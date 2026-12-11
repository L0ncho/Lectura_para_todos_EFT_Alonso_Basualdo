import { graphql, http, HttpResponse } from 'msw'
import { generos, libros, prestamos, usuarios } from './datos.js'
import { ESQUEMA } from './esquema.js'
import { esperarRed, respuestaFallaGraphql, respuestaFallaRest } from './red.js'
import { crearRaiz, existeLibro } from './resolutores.js'
import { MODOS } from './simulacion.js'
import { LIMITE_LIBROS_POR_GENERO } from '../config/api.js'
import { BASE_URL } from '../config/entorno.js'
import { MENSAJES } from '../config/mensajes.js'
import { convertirEntero } from '../utils/ids.js'
import { copiasDelLibro, ordenarPor, prestamosDelLibro } from '../utils/prestamos.js'

// Rutas relativas a la base del sitio, para que funcionen también en GitHub Pages
export const API = `${BASE_URL}api`
export const ENDPOINT_GRAPHQL = `${BASE_URL}graphql`

// Si la URL es de la API simulada (api/... o graphql, en el mismo origen y bajo la base del sitio).
// browser.js lo usa para advertir en la consola cuando una de ellas no tiene manejador
export function esPeticionDeLaApi(url) {
  const { origin, pathname } = new URL(url, location.href)
  if (origin !== location.origin) return false
  return pathname === API || pathname.startsWith(`${API}/`) || pathname === ENDPOINT_GRAPHQL
}

// Respuesta REST de error con cuerpo { mensaje }
function respuestaError(estado, mensaje) {
  return HttpResponse.json({ mensaje }, { status: estado })
}

function librosDelGenero(generoId) {
  return ordenarPor(
    libros.filter((libro) => libro.generoId === generoId),
    'titulo',
  )
}

// Cada libro del listado REST: sus datos, sus copias y quiénes lo tienen prestado
function resumenLibro(libro) {
  return {
    id: libro.id,
    titulo: libro.titulo,
    autor: libro.autor,
    isbn: libro.isbn,
    ...copiasDelLibro(libro, prestamos),
    usuariosConPrestamo: prestamosDelLibro(prestamos, libro.id).map((prestamo) => {
      const { id, nombre } = usuarios.find((usuario) => usuario.id === prestamo.usuarioId)
      return { id, nombre }
    }),
  }
}

// Revisa los parámetros de GET /api/libros. Devuelve { error } con la respuesta 400 o 404, o
// { genero, limite } si la petición es válida
function leerFiltroLibros(url) {
  const parametros = new URL(url).searchParams
  const generoId = parametros.get('genero')
  const limiteTexto = parametros.get('limite')

  if (!generoId) return { error: respuestaError(400, MENSAJES.generoRequerido) }

  const limite = limiteTexto === null ? LIMITE_LIBROS_POR_GENERO : convertirEntero(limiteTexto)
  if (limite === null || limite > LIMITE_LIBROS_POR_GENERO) {
    return { error: respuestaError(400, MENSAJES.limiteInvalido(LIMITE_LIBROS_POR_GENERO)) }
  }

  const genero = generos.find((item) => item.id === generoId)
  if (!genero) return { error: respuestaError(404, MENSAJES.generoInexistente(generoId)) }

  return { genero, limite }
}

// El ejecutor de GraphQL (graphql-js) se descarga recién con la primera consulta GraphQL, así su
// tamaño no retrasa la primera carga de las páginas que no usan GraphQL. La promesa se guarda para
// cargarlo una sola vez
let ejecutorGraphql

function cargarEjecutorGraphql() {
  ejecutorGraphql ??= import('graphql').then(({ buildSchema, graphql: ejecutar, GraphQLError }) => {
    const schema = buildSchema(ESQUEMA)
    const rootValue = crearRaiz(GraphQLError)
    return (source, variableValues, operationName) =>
      ejecutar({ schema, source, rootValue, variableValues, operationName })
  })
  return ejecutorGraphql
}

export const handlers = [
  // Géneros con la cantidad de libros de cada uno
  http.get(`${API}/generos`, async () => {
    const falla = respuestaFallaRest(await esperarRed())
    if (falla) return falla

    return HttpResponse.json(
      generos.map((genero) => ({ ...genero, totalLibros: librosDelGenero(genero.id).length })),
    )
  }),

  // Libros de un género, por título, con un máximo de LIMITE_LIBROS_POR_GENERO. total es la
  // cantidad real de libros del género, para mostrar "10 de 13"
  http.get(`${API}/libros`, async ({ request }) => {
    const { error, genero, limite } = leerFiltroLibros(request.url)
    // Una petición inválida o un género inexistente responde su error aunque esté activa una
    // falla simulada: la falla solo afecta a las peticiones válidas
    const modo = await esperarRed(error ? MODOS.normal : undefined)
    if (error) return error
    const falla = respuestaFallaRest(modo)
    if (falla) return falla

    const delGenero = librosDelGenero(genero.id)
    return HttpResponse.json({
      genero,
      total: delGenero.length,
      libros: delGenero.slice(0, limite).map(resumenLibro),
    })
  }),

  // Endpoint GraphQL único: cualquier operación se ejecuta contra el esquema
  graphql.link(ENDPOINT_GRAPHQL).operation(async ({ query, variables, operationName }) => {
    // Un id de libro inválido o inexistente responde su error (BAD_USER_INPUT o NOT_FOUND)
    // aunque esté activa una falla simulada, igual que en REST. Supone que el id llega como
    // variable ($id), como en las consultas de la aplicación; libro(id) es la única con id
    const libroInexistente = variables?.id !== undefined && !existeLibro(variables.id)
    const falla = respuestaFallaGraphql(await esperarRed(libroInexistente ? MODOS.normal : undefined))
    if (falla) return falla

    const ejecutar = await cargarEjecutorGraphql()
    // Una consulta anónima llega con operationName vacío; graphql espera undefined
    const resultado = await ejecutar(query, variables, operationName || undefined)
    return HttpResponse.json(resultado)
  }),
]
