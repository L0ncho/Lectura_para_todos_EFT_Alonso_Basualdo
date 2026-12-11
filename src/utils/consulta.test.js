import { derivarEstadoConsulta, derivarEstadoGraphql } from './consulta.js'
import { TIPOS_ERROR } from './errores.js'

const ERROR_SERVIDOR = { tipo: TIPOS_ERROR.servidor, estado: 500, mensaje: 'Falló.' }

describe('derivarEstadoConsulta', () => {
  it('sin ruta no carga ni muestra error, aunque haya un resultado anterior', () => {
    const resultado = { datos: ['a'], error: ERROR_SERVIDOR }
    expect(derivarEstadoConsulta({ hayRuta: false, terminada: true, resultado })).toEqual({
      datos: undefined,
      cargando: false,
      error: null,
    })
  })

  it('mientras la consulta actual no termina, carga sin mostrar los datos anteriores', () => {
    const resultado = { datos: ['de otro género'], error: null }
    expect(derivarEstadoConsulta({ hayRuta: true, terminada: false, resultado })).toEqual({
      datos: undefined,
      cargando: true,
      error: null,
    })
  })

  it('al terminar entrega los datos o el error de la consulta', () => {
    expect(derivarEstadoConsulta({ hayRuta: true, terminada: true, resultado: { datos: ['a'], error: null } })).toEqual({
      datos: ['a'],
      cargando: false,
      error: null,
    })
    expect(
      derivarEstadoConsulta({ hayRuta: true, terminada: true, resultado: { datos: undefined, error: ERROR_SERVIDOR } }),
    ).toEqual({ datos: undefined, cargando: false, error: ERROR_SERVIDOR })
  })
})

describe('derivarEstadoGraphql', () => {
  it('entrega el campo raíz de los datos', () => {
    expect(derivarEstadoGraphql({ data: { libro: { id: 1 } }, loading: false }, 'libro')).toEqual({
      datos: { id: 1 },
      cargando: false,
      error: null,
    })
  })

  it('mientras carga no entrega datos, aunque Apollo tenga unos anteriores', () => {
    expect(derivarEstadoGraphql({ data: { libro: { id: 1 } }, loading: true }, 'libro')).toEqual({
      datos: undefined,
      cargando: true,
      error: null,
    })
  })

  it('un libro null (no encontrado) o sin datos queda como undefined', () => {
    expect(derivarEstadoGraphql({ data: { libro: null }, loading: false }, 'libro').datos).toBeUndefined()
    expect(derivarEstadoGraphql({ data: undefined, loading: false }, 'libro').datos).toBeUndefined()
  })

  it('normaliza el error y descarta la cancelación', () => {
    expect(derivarEstadoGraphql({ loading: false, error: { red: true } }, 'libro').error.tipo).toBe(TIPOS_ERROR.red)
    const cancelacion = new DOMException('Abortado', 'AbortError')
    expect(derivarEstadoGraphql({ loading: false, error: cancelacion }, 'libro').error).toBeNull()
  })
})
