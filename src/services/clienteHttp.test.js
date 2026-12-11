import { waitFor } from '@testing-library/react'
import { http, HttpResponse } from 'msw'
import { RECURSO_GENEROS, recursoLibrosDelGenero } from './biblioteca.js'
import { obtenerJson } from './clienteHttp.js'
import { LIMITE_LIBROS_POR_GENERO, TIEMPO_LIMITE_MS } from '../config/api.js'
import { MENSAJES } from '../config/mensajes.js'
import { generos, libros } from '../mocks/datos.js'
import { API } from '../mocks/handlers.js'
import { DEMORAS_NAVEGADOR } from '../mocks/red.js'
import { guardarModoSimulacion, MODOS } from '../mocks/simulacion.js'
import { registrarPeticiones } from '../test/peticiones.js'
import { server } from '../test/servidor.js'
import { TIPOS_ERROR } from '../utils/errores.js'

// Integración del cliente REST con los handlers reales en msw/node. Casos especiales (cuerpos
// inválidos) con server.use. El servidor y la limpieza del modo de simulación están en
// src/test/configuracion.js

function obtener(recurso, opciones) {
  return obtenerJson(recurso.ruta, { validar: recurso.validar, ...opciones })
}

// Ejecuta la consulta esperando que falle y devuelve el error
async function errorDe(promesa) {
  try {
    await promesa
  } catch (error) {
    return error
  }
  throw new Error('La consulta debía fallar')
}

function responderEnGeneros(respuesta) {
  server.use(http.get(`${API}/generos`, () => respuesta))
}

describe('obtenerJson', () => {
  it('entrega los géneros validados', async () => {
    const datos = await obtener(RECURSO_GENEROS)
    expect(datos.map((genero) => genero.nombre)).toEqual(generos.map((genero) => genero.nombre))
  })

  it('pide los libros de un género con el límite de la API', async () => {
    const generoGrande = generos.find(
      (genero) => libros.filter((libro) => libro.generoId === genero.id).length > LIMITE_LIBROS_POR_GENERO,
    )
    const datos = await obtener(recursoLibrosDelGenero(generoGrande.id))

    expect(datos.libros).toHaveLength(LIMITE_LIBROS_POR_GENERO)
    expect(datos.total).toBe(libros.filter((libro) => libro.generoId === generoGrande.id).length)
  })

  it('sin validador rechaza la consulta sin pedirla', async () => {
    const peticiones = []
    server.events.on('request:start', ({ request }) => peticiones.push(request))

    const error = await errorDe(obtenerJson('/generos'))

    expect(error).toBeInstanceOf(TypeError)
    expect(peticiones).toHaveLength(0)
  })

  describe('errores normalizados', () => {
    it('género inexistente (404): "no-encontrado" con el mensaje de la API', async () => {
      expect(await errorDe(obtener(recursoLibrosDelGenero('terror')))).toEqual({
        tipo: TIPOS_ERROR.noEncontrado,
        estado: 404,
        mensaje: MENSAJES.generoInexistente('terror'),
      })
    })

    it('petición inválida (400): "desconocido" con el mensaje de la API', async () => {
      const error = await errorDe(obtenerJson('/libros?genero=novela&limite=50', { validar: () => true }))
      expect(error).toEqual({
        tipo: TIPOS_ERROR.desconocido,
        estado: 400,
        mensaje: MENSAJES.limiteInvalido(LIMITE_LIBROS_POR_GENERO),
      })
    })

    it('modo "error del servidor": "servidor"', async () => {
      guardarModoSimulacion(MODOS.errorServidor)
      expect(await errorDe(obtener(RECURSO_GENEROS))).toEqual({
        tipo: TIPOS_ERROR.servidor,
        estado: 500,
        mensaje: MENSAJES.servidor,
      })
    })

    it('un error sin cuerpo legible usa el mensaje del catálogo', async () => {
      responderEnGeneros(new HttpResponse('<html>', { status: 503 }))
      expect((await errorDe(obtener(RECURSO_GENEROS))).mensaje).toBe(MENSAJES.servidor)
    })

    it('un error JSON sin el campo mensaje usa el mensaje del catálogo', async () => {
      responderEnGeneros(HttpResponse.json({ detalle: 'otro formato' }, { status: 500 }))
      expect((await errorDe(obtener(RECURSO_GENEROS))).mensaje).toBe(MENSAJES.servidor)
    })

    it('modo "sin conexión": "red"', async () => {
      guardarModoSimulacion(MODOS.sinConexion)
      expect((await errorDe(obtener(RECURSO_GENEROS))).tipo).toBe(TIPOS_ERROR.red)
    })

    it('datos que no pasan el validador: "datos-incompletos"', async () => {
      responderEnGeneros(HttpResponse.json([{ id: 'novela' }]))
      expect((await errorDe(obtener(RECURSO_GENEROS))).tipo).toBe(TIPOS_ERROR.datosIncompletos)
    })

    it('un cuerpo 200 que no es JSON: "datos-incompletos"', async () => {
      responderEnGeneros(new HttpResponse('{ incompleto', { headers: { 'Content-Type': 'application/json' } }))
      expect((await errorDe(obtener(RECURSO_GENEROS))).tipo).toBe(TIPOS_ERROR.datosIncompletos)
    })
  })

  describe('cancelación y tiempo límite', () => {
    afterEach(() => jest.useRealTimers())

    it('con una señal ya cancelada: "cancelado"', async () => {
      const controlador = new AbortController()
      controlador.abort()
      expect((await errorDe(obtener(RECURSO_GENEROS, { signal: controlador.signal }))).tipo).toBe(
        TIPOS_ERROR.cancelado,
      )
    })

    it('cancelar mientras espera la respuesta: "cancelado"', async () => {
      guardarModoSimulacion(MODOS.sinRespuesta)
      const peticiones = registrarPeticiones(`${API}/generos`)
      const controlador = new AbortController()
      const consulta = errorDe(obtener(RECURSO_GENEROS, { signal: controlador.signal }))
      // La petición ya llegó al servidor, que no responde
      await waitFor(() => expect(peticiones).toHaveLength(1))

      controlador.abort()

      expect((await consulta).tipo).toBe(TIPOS_ERROR.cancelado)
    })

    it('un cuerpo que no termina de llegar también agota el plazo', async () => {
      jest.useFakeTimers()
      // Responde los encabezados, pero el cuerpo nunca se cierra
      responderEnGeneros(
        new HttpResponse(new ReadableStream({ start() {} }), { headers: { 'Content-Type': 'application/json' } }),
      )
      const consulta = errorDe(obtener(RECURSO_GENEROS))

      await jest.advanceTimersByTimeAsync(TIEMPO_LIMITE_MS)

      expect((await consulta).tipo).toBe(TIPOS_ERROR.tiempoAgotado)
    })

    it('modo "respuesta lenta": llega antes del plazo', async () => {
      jest.useFakeTimers()
      guardarModoSimulacion(MODOS.lenta)
      const consulta = obtener(RECURSO_GENEROS)

      await jest.advanceTimersByTimeAsync(DEMORAS_NAVEGADOR.lenta)

      expect(await consulta).toHaveLength(generos.length)
      // El temporizador del plazo se limpió al responder
      expect(jest.getTimerCount()).toBe(0)
    })

    it('modo "sin respuesta": al vencer el plazo da "tiempo-agotado"', async () => {
      jest.useFakeTimers()
      guardarModoSimulacion(MODOS.sinRespuesta)
      const consulta = errorDe(obtener(RECURSO_GENEROS))

      await jest.advanceTimersByTimeAsync(TIEMPO_LIMITE_MS)

      expect(await consulta).toEqual({ tipo: TIPOS_ERROR.tiempoAgotado, estado: null, mensaje: MENSAJES.tiempoAgotado })
    })
  })
})

describe('recursoLibrosDelGenero', () => {
  it('arma la ruta con el género (codificado) y el límite', () => {
    expect(recursoLibrosDelGenero('ciencia-ficcion').ruta).toBe(
      `/libros?genero=ciencia-ficcion&limite=${LIMITE_LIBROS_POR_GENERO}`,
    )
    expect(recursoLibrosDelGenero('a&b').ruta).toBe(`/libros?genero=a%26b&limite=${LIMITE_LIBROS_POR_GENERO}`)
  })

  it('sin género no hay consulta', () => {
    expect(recursoLibrosDelGenero('')).toBeNull()
    expect(recursoLibrosDelGenero(null)).toBeNull()
    expect(recursoLibrosDelGenero(undefined)).toBeNull()
  })
})
