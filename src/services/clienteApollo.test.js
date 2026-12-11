import { gql } from '@apollo/client'
import { CombinedGraphQLErrors } from '@apollo/client/errors'
import { waitFor } from '@testing-library/react'
import { graphql, http, HttpResponse } from 'msw'
import { clienteApollo, crearClienteApollo, reiniciarClienteApollo } from './clienteApollo.js'
import { DETALLE_LIBRO, USUARIOS_CON_PRESTAMOS, variablesDetalleLibro } from './consultas.js'
import { TIEMPO_LIMITE_MS } from '../config/api.js'
import { MENSAJES } from '../config/mensajes.js'
import { libros, prestamos, usuarios } from '../mocks/datos.js'
import { ENDPOINT_GRAPHQL } from '../mocks/handlers.js'
import { guardarModoSimulacion, MODOS } from '../mocks/simulacion.js'
import { server } from '../test/servidor.js'
import { normalizarError, TIPOS_ERROR } from '../utils/errores.js'
import { prestamosDelLibro } from '../utils/prestamos.js'

// Integración del cliente Apollo real (HttpLink + InMemoryCache) con el handler GraphQL real en
// msw/node. Cada prueba usa un cliente nuevo para partir con la caché vacía. El servidor y la
// limpieza del modo de simulación están en src/test/configuracion.js

let cliente
let peticiones

// Un libro con préstamos, para revisar las relaciones
const LIBRO_PRESTADO = libros.find((libro) => prestamosDelLibro(prestamos, libro.id).length > 0)

function consultarLibro(libroId) {
  return cliente.query({ query: DETALLE_LIBRO, variables: variablesDetalleLibro(libroId) })
}

// Ejecuta la consulta esperando que falle y devuelve el error tal como lo entrega Apollo
async function errorDe(promesa) {
  try {
    await promesa
  } catch (error) {
    return error
  }
  throw new Error('La consulta debía fallar')
}

beforeEach(() => {
  cliente = crearClienteApollo()
  peticiones = []
  server.events.on('request:start', ({ request }) => peticiones.push(request))
})

describe('consultas', () => {
  it('DetalleLibro trae el libro con sus préstamos y cada usuario', async () => {
    const { data } = await consultarLibro(String(LIBRO_PRESTADO.id))

    expect(data.libro).toMatchObject({ id: LIBRO_PRESTADO.id, titulo: LIBRO_PRESTADO.titulo })
    expect(data.libro.prestamos.map((prestamo) => prestamo.usuario.id).sort()).toEqual(
      prestamosDelLibro(prestamos, LIBRO_PRESTADO.id).map((prestamo) => prestamo.usuarioId).sort(),
    )
    // La petición fue a la ruta relativa a la base, resuelta contra la location
    expect(new URL(peticiones[0].url).pathname).toBe('/graphql')
  })

  it('UsuariosConPrestamos trae a todos los usuarios', async () => {
    const { data } = await cliente.query({ query: USUARIOS_CON_PRESTAMOS })
    expect(data.usuarios).toHaveLength(usuarios.length)
  })

  it('los objetos quedan normalizados por tipo e id en la caché', async () => {
    await consultarLibro(String(LIBRO_PRESTADO.id))
    const cache = cliente.cache.extract()
    const prestamo = prestamosDelLibro(prestamos, LIBRO_PRESTADO.id)[0]

    for (const objeto of [
      { __typename: 'Libro', id: LIBRO_PRESTADO.id },
      { __typename: 'Prestamo', id: prestamo.id },
      { __typename: 'Usuario', id: prestamo.usuarioId },
      { __typename: 'Genero', id: LIBRO_PRESTADO.generoId },
    ]) {
      expect(cache).toHaveProperty([cliente.cache.identify(objeto)])
    }
  })

  it('cada consulta va al servidor (network-only): una falla elegida después se ve', async () => {
    await consultarLibro('1')
    guardarModoSimulacion(MODOS.errorServidor)

    const error = await errorDe(consultarLibro('1'))

    expect(normalizarError(error).tipo).toBe(TIPOS_ERROR.servidor)
    expect(peticiones).toHaveLength(2)
  })

  it('"7" y "007" son el mismo libro; un id inválido no genera variables', () => {
    expect(variablesDetalleLibro('007')).toEqual(variablesDetalleLibro('7'))
    expect(variablesDetalleLibro('abc')).toBeNull()
    expect(variablesDetalleLibro('0')).toBeNull()
  })

  it('reiniciarClienteApollo vacía la caché (por defecto, la del cliente de la aplicación)', async () => {
    await clienteApollo.query({ query: DETALLE_LIBRO, variables: { id: '1' } })
    expect(Object.keys(clienteApollo.cache.extract())).not.toHaveLength(0)

    await reiniciarClienteApollo()

    expect(clienteApollo.cache.extract()).toEqual({})
  })
})

describe('errores normalizados', () => {
  it('libro inexistente: "no-encontrado" con el mensaje de la API', async () => {
    const error = await errorDe(consultarLibro('999'))

    expect(CombinedGraphQLErrors.is(error)).toBe(true)
    expect(normalizarError(error)).toEqual({
      tipo: TIPOS_ERROR.noEncontrado,
      estado: null,
      mensaje: MENSAJES.libroInexistente('999'),
    })
  })

  it('id inválido enviado igual: "no-encontrado" (BAD_USER_INPUT)', async () => {
    const error = await errorDe(cliente.query({ query: DETALLE_LIBRO, variables: { id: 'abc' } }))
    expect(normalizarError(error)).toEqual({
      tipo: TIPOS_ERROR.noEncontrado,
      estado: null,
      mensaje: MENSAJES.libroIdInvalido('abc'),
    })
  })

  it('modo "error del servidor": "servidor"', async () => {
    guardarModoSimulacion(MODOS.errorServidor)
    const error = await errorDe(cliente.query({ query: USUARIOS_CON_PRESTAMOS }))
    expect(normalizarError(error)).toEqual({ tipo: TIPOS_ERROR.servidor, estado: null, mensaje: MENSAJES.servidor })
  })

  it('modo "sin conexión": "red"', async () => {
    guardarModoSimulacion(MODOS.sinConexion)
    const error = await errorDe(cliente.query({ query: USUARIOS_CON_PRESTAMOS }))
    expect(normalizarError(error).tipo).toBe(TIPOS_ERROR.red)
  })

  it('cancelar mientras espera la respuesta: "cancelado"', async () => {
    guardarModoSimulacion(MODOS.sinRespuesta)
    const controlador = new AbortController()
    const consulta = errorDe(
      cliente.query({
        query: USUARIOS_CON_PRESTAMOS,
        context: { fetchOptions: { signal: controlador.signal } },
      }),
    )
    // La petición ya llegó al servidor, que no responde
    await waitFor(() => expect(peticiones).toHaveLength(1))
    controlador.abort()

    expect(normalizarError(await consulta).tipo).toBe(TIPOS_ERROR.cancelado)
  })

  describe('tiempo límite', () => {
    afterEach(() => jest.useRealTimers())

    it('modo "sin respuesta": al vencer el plazo da "tiempo-agotado"', async () => {
      jest.useFakeTimers()
      guardarModoSimulacion(MODOS.sinRespuesta)
      const consulta = errorDe(cliente.query({ query: USUARIOS_CON_PRESTAMOS }))

      await jest.advanceTimersByTimeAsync(TIEMPO_LIMITE_MS)

      expect(normalizarError(await consulta)).toEqual({
        tipo: TIPOS_ERROR.tiempoAgotado,
        estado: null,
        mensaje: MENSAJES.tiempoAgotado,
      })
    })
  })
})

describe('validación', () => {
  it('un libro con datos inválidos da "datos-incompletos" y no entra a la caché', async () => {
    server.use(
      graphql.query('DetalleLibro', () =>
        HttpResponse.json({ data: { libro: { __typename: 'Libro', id: 1, titulo: 'Sin autor ni copias' } } }),
      ),
    )

    const error = await errorDe(consultarLibro('1'))

    expect(normalizarError(error).tipo).toBe(TIPOS_ERROR.datosIncompletos)
    expect(cliente.cache.extract()).not.toHaveProperty([cliente.cache.identify({ __typename: 'Libro', id: 1 })])
  })

  it('usuarios con datos inválidos dan "datos-incompletos"', async () => {
    server.use(graphql.query('UsuariosConPrestamos', () => HttpResponse.json({ data: { usuarios: null } })))
    const error = await errorDe(cliente.query({ query: USUARIOS_CON_PRESTAMOS }))
    expect(normalizarError(error).tipo).toBe(TIPOS_ERROR.datosIncompletos)
  })

  it('un cuerpo que no es JSON da "datos-incompletos"', async () => {
    server.use(
      http.post(ENDPOINT_GRAPHQL, () => new HttpResponse('{ incompleto', { headers: { 'Content-Type': 'application/json' } })),
    )
    const error = await errorDe(cliente.query({ query: USUARIOS_CON_PRESTAMOS }))
    expect(normalizarError(error).tipo).toBe(TIPOS_ERROR.datosIncompletos)
  })

  it('una operación sin validador se rechaza sin enviarla', async () => {
    const sinValidador = gql`
      query TitulosSinValidar {
        usuarios {
          id
        }
      }
    `
    const error = await errorDe(cliente.query({ query: sinValidador }))

    expect(error.message).toContain('TitulosSinValidar')
    expect(normalizarError(error).tipo).toBe(TIPOS_ERROR.desconocido)
    expect(peticiones).toHaveLength(0)
  })
})
