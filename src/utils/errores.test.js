import {
  crearErrorDatosIncompletos,
  crearErrorTiempoAgotado,
  errorIdInvalido,
  normalizarError,
  TIPOS_ERROR,
  tituloError,
} from './errores.js'
import { MENSAJES } from '../config/mensajes.js'

// Errores con la forma de los de Apollo 4 (se reconocen por name, sin importar Apollo)
function errorApollo(nombre, propiedades) {
  return Object.assign(new Error(nombre), { name: nombre, ...propiedades })
}

describe('normalizarError', () => {
  it('un error ya normalizado se devuelve igual', () => {
    const error = { tipo: TIPOS_ERROR.servidor, estado: 500, mensaje: 'Falló.' }
    expect(normalizarError(error)).toBe(error)
  })

  it.each([
    ['tiempo agotado', crearErrorTiempoAgotado(), TIPOS_ERROR.tiempoAgotado, MENSAJES.tiempoAgotado],
    ['datos incompletos', crearErrorDatosIncompletos(new SyntaxError('JSON')), TIPOS_ERROR.datosIncompletos, MENSAJES.datosIncompletos],
    ['cancelación', new DOMException('Abortado', 'AbortError'), TIPOS_ERROR.cancelado, MENSAJES.cancelado],
    ['falla de red', { red: true }, TIPOS_ERROR.red, MENSAJES.red],
  ])('%s', (_caso, error, tipo, mensaje) => {
    expect(normalizarError(error)).toEqual({ tipo, estado: null, mensaje })
  })

  it('el tiempo agotado gana aunque el error también parezca una cancelación', () => {
    const error = Object.assign(crearErrorTiempoAgotado(), { name: 'AbortError' })
    expect(normalizarError(error).tipo).toBe(TIPOS_ERROR.tiempoAgotado)
  })

  it.each([
    [404, 'No existe el género «x».', TIPOS_ERROR.noEncontrado],
    [500, 'Falló el servidor.', TIPOS_ERROR.servidor],
    [503, 'En mantenimiento.', TIPOS_ERROR.servidor],
    [400, 'Indica un género.', TIPOS_ERROR.desconocido],
  ])('respuesta HTTP %i con mensaje: usa el mensaje del servidor', (estado, mensaje, tipo) => {
    expect(normalizarError({ estado, mensaje })).toEqual({ tipo, estado, mensaje })
  })

  it.each([
    [404, MENSAJES.noEncontrado],
    [500, MENSAJES.servidor],
    [400, MENSAJES.desconocido],
  ])('respuesta HTTP %i sin mensaje (o en blanco): usa el del catálogo', (estado, mensaje) => {
    expect(normalizarError({ estado }).mensaje).toBe(mensaje)
    expect(normalizarError({ estado, mensaje: '   ' }).mensaje).toBe(mensaje)
  })

  describe('errores de Apollo', () => {
    it.each([
      ['NOT_FOUND', 'No existe un libro con el id «99».', TIPOS_ERROR.noEncontrado],
      ['BAD_USER_INPUT', 'El id de libro «abc» no es válido.', TIPOS_ERROR.noEncontrado],
      ['INTERNAL_SERVER_ERROR', 'Falló.', TIPOS_ERROR.servidor],
    ])('CombinedGraphQLErrors con código %s', (code, message, tipo) => {
      const error = errorApollo('CombinedGraphQLErrors', {
        errors: [{ message: 'sin código' }, { message, extensions: { code } }],
      })
      expect(normalizarError(error)).toEqual({ tipo, estado: null, mensaje: message })
    })

    it.each([
      ['NOT_FOUND', MENSAJES.noEncontrado],
      ['INTERNAL_SERVER_ERROR', MENSAJES.servidor],
    ])('CombinedGraphQLErrors %s sin mensaje usa el del catálogo', (code, mensaje) => {
      const error = errorApollo('CombinedGraphQLErrors', { errors: [{ message: '', extensions: { code } }] })
      expect(normalizarError(error).mensaje).toBe(mensaje)
    })

    it('CombinedGraphQLErrors con un código no previsto o sin código queda como "desconocido"', () => {
      for (const errors of [[{ message: 'x', extensions: { code: 'OTRO' } }], [{ message: 'x' }]]) {
        expect(normalizarError(errorApollo('CombinedGraphQLErrors', { errors }))).toEqual({
          tipo: TIPOS_ERROR.desconocido,
          estado: null,
          mensaje: MENSAJES.desconocido,
        })
      }
    })

    it('ServerError: se normaliza por su código HTTP, con el mensaje del cuerpo si lo trae', () => {
      const conMensaje = errorApollo('ServerError', {
        statusCode: 502,
        bodyText: JSON.stringify({ errors: [{ message: 'Puerta de enlace caída.' }] }),
      })
      const sinCuerpo = errorApollo('ServerError', { statusCode: 404, bodyText: 'no es JSON' })
      const sinMensaje = errorApollo('ServerError', { statusCode: 500, bodyText: '{"errors":[{}]}' })

      expect(normalizarError(conMensaje)).toEqual({ tipo: TIPOS_ERROR.servidor, estado: 502, mensaje: 'Puerta de enlace caída.' })
      expect(normalizarError(sinCuerpo)).toEqual({ tipo: TIPOS_ERROR.noEncontrado, estado: 404, mensaje: MENSAJES.noEncontrado })
      expect(normalizarError(sinMensaje).mensaje).toBe(MENSAJES.servidor)
    })

    it('ServerParseError (cuerpo ilegible) queda como "datos-incompletos"', () => {
      expect(normalizarError(errorApollo('ServerParseError', { statusCode: 200 })).tipo).toBe(
        TIPOS_ERROR.datosIncompletos,
      )
    })
  })

  it.each([
    ['un error de programación', new TypeError('x is not a function')],
    ['un valor que no es un error', 'texto'],
    ['null', null],
  ])('%s queda como "desconocido", sin culpar a la conexión', (_caso, error) => {
    expect(normalizarError(error)).toEqual({ tipo: TIPOS_ERROR.desconocido, estado: null, mensaje: MENSAJES.desconocido })
  })
})

describe('errorIdInvalido', () => {
  it('se informa como "no encontrado" con el mensaje indicado', () => {
    expect(errorIdInvalido(MENSAJES.libroIdInvalido('abc'))).toEqual({
      tipo: TIPOS_ERROR.noEncontrado,
      estado: null,
      mensaje: MENSAJES.libroIdInvalido('abc'),
    })
  })
})

describe('tituloError', () => {
  it('cada tipo mostrable tiene su título y uno desconocido usa el genérico', () => {
    expect(tituloError(TIPOS_ERROR.red)).toBe('Sin conexión')
    expect(tituloError(TIPOS_ERROR.tiempoAgotado)).toBe('Tiempo agotado')
    expect(tituloError('otro')).toBe('Error inesperado')
  })
})
