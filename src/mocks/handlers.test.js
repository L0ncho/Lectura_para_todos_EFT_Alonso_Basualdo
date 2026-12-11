import { generos, libros, prestamos, usuarios } from './datos.js'
import { API, ENDPOINT_GRAPHQL, esPeticionDeLaApi } from './handlers.js'
import { guardarModoSimulacion, MODOS } from './simulacion.js'
import { LIMITE_LIBROS_POR_GENERO } from '../config/api.js'
import { MENSAJES } from '../config/mensajes.js'
import { simularSoloFecha } from '../test/temporizadores.js'
import { fechaIso } from '../utils/fechas.js'
import {
  copiasDelLibro,
  fechasDelPrestamo,
  ordenarPor,
  prestamosDelLibro,
  prestamosDelUsuario,
} from '../utils/prestamos.js'

// Pruebas de los handlers REST y GraphQL reales con msw/node, sin pasar por los clientes: así se
// verifica la respuesta tal como la entrega la API simulada. Los valores esperados se calculan
// desde los datos y las utilidades, no se escriben a mano. El servidor MSW y la limpieza de
// sessionStorage (modo de simulación) están en src/test/configuracion.js

const HOY = '2026-12-10'

function librosDelGenero(generoId) {
  return ordenarPor(
    libros.filter((libro) => libro.generoId === generoId),
    'titulo',
  )
}

function nombreUsuario(usuarioId) {
  return usuarios.find((usuario) => usuario.id === usuarioId).nombre
}

function consultarGraphql(query, variables) {
  return fetch(ENDPOINT_GRAPHQL, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ query, variables }),
  })
}

const CONSULTA_LIBRO = `
  query DetalleLibro($id: ID!) {
    libro(id: $id) {
      id
      titulo
      autor
      isbn
      anioPublicacion
      sinopsis
      genero { id nombre }
      copiasTotales
      copiasPrestadas
      copiasDisponibles
      prestamos { id fechaPrestamo fechaDevolucion usuario { id nombre } }
    }
  }
`

const CONSULTA_USUARIOS = `
  query UsuariosConPrestamos {
    usuarios {
      id
      nombre
      prestamos { id fechaPrestamo fechaDevolucion libro { id titulo autor isbn } }
    }
  }
`

// Fecha fija para las fechas de los préstamos, con los temporizadores reales (las demoras del mock
// siguen corriendo)
beforeEach(() => {
  simularSoloFecha()
  jest.setSystemTime(new Date(`${HOY}T12:00:00`))
})

afterEach(() => jest.useRealTimers())

describe('GET /api/generos', () => {
  it('responde cada género con su cantidad de libros', async () => {
    const respuesta = await fetch(`${API}/generos`)

    expect(respuesta.status).toBe(200)
    expect(await respuesta.json()).toEqual(
      generos.map((genero) => ({ ...genero, totalLibros: librosDelGenero(genero.id).length })),
    )
  })

  it('en modo "error del servidor" responde 500 con { mensaje }', async () => {
    guardarModoSimulacion(MODOS.errorServidor)

    const respuesta = await fetch(`${API}/generos`)

    expect(respuesta.status).toBe(500)
    expect(await respuesta.json()).toEqual({ mensaje: MENSAJES.servidor })
  })

  it('en modo "sin conexión" la petición falla como un error de red', async () => {
    guardarModoSimulacion(MODOS.sinConexion)

    await expect(fetch(`${API}/generos`)).rejects.toThrow(TypeError)
  })
})

describe('GET /api/libros', () => {
  // El género con más libros que el límite (los datos garantizan que existe: datos.test.js)
  const generoGrande = generos.find(
    (genero) => librosDelGenero(genero.id).length > LIMITE_LIBROS_POR_GENERO,
  )

  it(`entrega como máximo ${LIMITE_LIBROS_POR_GENERO} libros por género, por título, y el total real`, async () => {
    const delGenero = librosDelGenero(generoGrande.id)

    const respuesta = await fetch(`${API}/libros?genero=${generoGrande.id}`)
    const cuerpo = await respuesta.json()

    expect(respuesta.status).toBe(200)
    expect(cuerpo.genero).toEqual(generoGrande)
    expect(cuerpo.total).toBe(delGenero.length)
    expect(cuerpo.libros.map((libro) => libro.titulo)).toEqual(
      delGenero.slice(0, LIMITE_LIBROS_POR_GENERO).map((libro) => libro.titulo),
    )
  })

  it('cada libro trae título, autor, ISBN, copias y los usuarios que lo tienen prestado', async () => {
    const cuerpo = await (await fetch(`${API}/libros?genero=${generoGrande.id}`)).json()

    for (const recibido of cuerpo.libros) {
      const libro = libros.find((item) => item.id === recibido.id)
      expect(recibido).toEqual({
        id: libro.id,
        titulo: libro.titulo,
        autor: libro.autor,
        isbn: libro.isbn,
        ...copiasDelLibro(libro, prestamos),
        usuariosConPrestamo: prestamosDelLibro(prestamos, libro.id).map((prestamo) => ({
          id: prestamo.usuarioId,
          nombre: nombreUsuario(prestamo.usuarioId),
        })),
      })
    }
  })

  it('un género con menos libros que el límite los entrega todos', async () => {
    const generoChico = generos.find(
      (genero) => librosDelGenero(genero.id).length < LIMITE_LIBROS_POR_GENERO,
    )

    const cuerpo = await (await fetch(`${API}/libros?genero=${generoChico.id}`)).json()

    expect(cuerpo.libros).toHaveLength(librosDelGenero(generoChico.id).length)
    expect(cuerpo.total).toBe(cuerpo.libros.length)
  })

  it('respeta un límite menor indicado en la petición', async () => {
    const cuerpo = await (await fetch(`${API}/libros?genero=${generoGrande.id}&limite=3`)).json()

    expect(cuerpo.libros).toHaveLength(3)
    expect(cuerpo.total).toBe(librosDelGenero(generoGrande.id).length)
  })

  it('sin género responde 400', async () => {
    const respuesta = await fetch(`${API}/libros`)

    expect(respuesta.status).toBe(400)
    expect(await respuesta.json()).toEqual({ mensaje: MENSAJES.generoRequerido })
  })

  it.each(['0', `${LIMITE_LIBROS_POR_GENERO + 1}`, 'abc', '2.5', ''])(
    'con limite=%j responde 400',
    async (limite) => {
      const respuesta = await fetch(`${API}/libros?genero=${generoGrande.id}&limite=${limite}`)

      expect(respuesta.status).toBe(400)
      expect(await respuesta.json()).toEqual({
        mensaje: MENSAJES.limiteInvalido(LIMITE_LIBROS_POR_GENERO),
      })
    },
  )

  it('un género inexistente responde 404', async () => {
    const respuesta = await fetch(`${API}/libros?genero=terror`)

    expect(respuesta.status).toBe(404)
    expect(await respuesta.json()).toEqual({ mensaje: MENSAJES.generoInexistente('terror') })
  })

  it.each([
    ['sin género', `${API}/libros`, 400],
    ['límite inválido', `${API}/libros?genero=poesia&limite=0`, 400],
    ['género inexistente', `${API}/libros?genero=terror`, 404],
  ])('una petición con %s tiene prioridad sobre una falla simulada', async (_caso, url, estado) => {
    guardarModoSimulacion(MODOS.errorServidor)

    const respuesta = await fetch(url)

    expect(respuesta.status).toBe(estado)
  })

  it('en modo "error del servidor" una petición válida responde 500', async () => {
    guardarModoSimulacion(MODOS.errorServidor)

    const respuesta = await fetch(`${API}/libros?genero=${generoGrande.id}`)

    expect(respuesta.status).toBe(500)
    expect(await respuesta.json()).toEqual({ mensaje: MENSAJES.servidor })
  })

  it('en modo "sin conexión" la petición falla como un error de red', async () => {
    guardarModoSimulacion(MODOS.sinConexion)

    await expect(fetch(`${API}/libros?genero=${generoGrande.id}`)).rejects.toThrow(TypeError)
  })
})

describe('GraphQL: consulta DetalleLibro', () => {
  // El libro con más préstamos, para revisar varias fechas y usuarios
  const libro = libros.reduce((mayor, actual) =>
    prestamosDelLibro(prestamos, actual.id).length > prestamosDelLibro(prestamos, mayor.id).length
      ? actual
      : mayor,
  )

  it('trae el libro con su año, su sinopsis, su género, sus copias y sus préstamos con usuario y fechas', async () => {
    const respuesta = await consultarGraphql(CONSULTA_LIBRO, { id: String(libro.id) })

    expect(respuesta.status).toBe(200)
    expect(await respuesta.json()).toEqual({
      data: {
        libro: {
          id: libro.id,
          titulo: libro.titulo,
          autor: libro.autor,
          isbn: libro.isbn,
          anioPublicacion: libro.anioPublicacion,
          sinopsis: libro.sinopsis,
          genero: generos.find((genero) => genero.id === libro.generoId),
          ...copiasDelLibro(libro, prestamos),
          prestamos: prestamosDelLibro(prestamos, libro.id).map((prestamo) => ({
            id: prestamo.id,
            ...fechasDelPrestamo(prestamo, HOY),
            usuario: { id: prestamo.usuarioId, nombre: nombreUsuario(prestamo.usuarioId) },
          })),
        },
      },
    })
  })

  it('las fechas se calculan desde el día de hoy', async () => {
    const cuerpo = await (await consultarGraphql(CONSULTA_LIBRO, { id: String(libro.id) })).json()
    const [primero] = prestamosDelLibro(prestamos, libro.id)

    expect(fechaIso(Date.now())).toBe(HOY)
    expect(cuerpo.data.libro.prestamos[0].fechaPrestamo).toBe(fechasDelPrestamo(primero, HOY).fechaPrestamo)
  })

  it('responde solo los campos que pide la consulta', async () => {
    const cuerpo = await (
      await consultarGraphql('query ($id: ID!) { libro(id: $id) { titulo } }', { id: String(libro.id) })
    ).json()

    expect(cuerpo).toEqual({ data: { libro: { titulo: libro.titulo } } })
  })

  it('un id inválido responde libro null y un error BAD_USER_INPUT, aunque haya una falla simulada', async () => {
    guardarModoSimulacion(MODOS.errorServidor)

    const cuerpo = await (await consultarGraphql(CONSULTA_LIBRO, { id: 'abc' })).json()

    expect(cuerpo.data).toEqual({ libro: null })
    expect(cuerpo.errors[0]).toMatchObject({
      message: MENSAJES.libroIdInvalido('abc'),
      extensions: { code: 'BAD_USER_INPUT' },
    })
  })

  it('un id inexistente responde un error NOT_FOUND, aunque haya una falla simulada', async () => {
    guardarModoSimulacion(MODOS.errorServidor)

    const respuesta = await consultarGraphql(CONSULTA_LIBRO, { id: '999' })
    const cuerpo = await respuesta.json()

    expect(respuesta.status).toBe(200)
    expect(cuerpo.errors[0]).toMatchObject({
      message: MENSAJES.libroInexistente('999'),
      extensions: { code: 'NOT_FOUND' },
    })
  })
})

describe('GraphQL: consulta UsuariosConPrestamos', () => {
  it('trae los usuarios por nombre, cada uno con sus libros prestados y las fechas', async () => {
    const respuesta = await consultarGraphql(CONSULTA_USUARIOS)

    expect(respuesta.status).toBe(200)
    expect(await respuesta.json()).toEqual({
      data: {
        usuarios: ordenarPor(usuarios, 'nombre').map((usuario) => ({
          id: usuario.id,
          nombre: usuario.nombre,
          prestamos: prestamosDelUsuario(prestamos, usuario.id).map((prestamo) => {
            const libro = libros.find((item) => item.id === prestamo.libroId)
            return {
              id: prestamo.id,
              ...fechasDelPrestamo(prestamo, HOY),
              libro: { id: libro.id, titulo: libro.titulo, autor: libro.autor, isbn: libro.isbn },
            }
          }),
        })),
      },
    })
  })

  it('un usuario sin préstamos trae la lista vacía', async () => {
    const sinPrestamos = usuarios.find((usuario) => prestamosDelUsuario(prestamos, usuario.id).length === 0)

    const cuerpo = await (await consultarGraphql(CONSULTA_USUARIOS)).json()

    expect(cuerpo.data.usuarios.find((usuario) => usuario.id === sinPrestamos.id).prestamos).toEqual([])
  })

  it('en modo "error del servidor" responde 500 con errors e INTERNAL_SERVER_ERROR', async () => {
    guardarModoSimulacion(MODOS.errorServidor)

    const respuesta = await consultarGraphql(CONSULTA_USUARIOS)

    expect(respuesta.status).toBe(500)
    expect(await respuesta.json()).toEqual({
      errors: [{ message: MENSAJES.servidor, extensions: { code: 'INTERNAL_SERVER_ERROR' } }],
    })
  })

  it('en modo "sin conexión" la petición falla como un error de red', async () => {
    guardarModoSimulacion(MODOS.sinConexion)

    await expect(consultarGraphql(CONSULTA_USUARIOS)).rejects.toThrow(TypeError)
  })
})

describe('modos de respuesta lenta y sin respuesta', () => {
  // Temporizadores falsos completos: se avanza el tiempo sin esperarlo de verdad
  beforeEach(() => jest.useFakeTimers())

  // Inicia la petición y devuelve una función que informa su estado actual
  function iniciar(peticion) {
    let estado = 'pendiente'
    peticion.then(
      () => (estado = 'respondida'),
      (error) => (estado = error.name),
    )
    return () => estado
  }

  it.each([
    ['REST', () => fetch(`${API}/generos`)],
    ['GraphQL', () => consultarGraphql(CONSULTA_USUARIOS)],
  ])('%s en modo "lenta" responde recién a los 4 segundos', async (_api, consultar) => {
    guardarModoSimulacion(MODOS.lenta)
    const estado = iniciar(consultar())

    await jest.advanceTimersByTimeAsync(3999)
    expect(estado()).toBe('pendiente')

    await jest.advanceTimersByTimeAsync(1)
    expect(estado()).toBe('respondida')
  })

  it.each([
    ['REST', (signal) => fetch(`${API}/generos`, { signal })],
    [
      'GraphQL',
      (signal) =>
        fetch(ENDPOINT_GRAPHQL, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ query: CONSULTA_USUARIOS }),
          signal,
        }),
    ],
  ])('%s en modo "sin respuesta" nunca responde; solo termina si el cliente aborta', async (_api, consultar) => {
    guardarModoSimulacion(MODOS.sinRespuesta)
    const controlador = new AbortController()
    const peticion = consultar(controlador.signal)
    const estado = iniciar(peticion)

    await jest.advanceTimersByTimeAsync(60000)
    expect(estado()).toBe('pendiente')

    controlador.abort()
    await peticion.catch(() => {})
    expect(estado()).toBe('AbortError')
  })
})

describe('esPeticionDeLaApi', () => {
  it.each([
    [`${API}/libros?genero=poesia`, true],
    [`${API}/generos`, true],
    [API, true],
    [ENDPOINT_GRAPHQL, true],
    ['/apis', false],
    ['/assets/index.js', false],
    ['https://otro-sitio.cl/api/libros', false],
  ])('%s → %s', (url, esperado) => {
    expect(esPeticionDeLaApi(url)).toBe(esperado)
  })
})
