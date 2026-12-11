import { act, renderHook, waitFor } from '@testing-library/react'
import { http, HttpResponse } from 'msw'
import { useConsulta } from './useConsulta.js'
import { TIEMPO_LIMITE_MS } from '../config/api.js'
import { generos } from '../mocks/datos.js'
import { API } from '../mocks/handlers.js'
import { guardarModoSimulacion, MODOS } from '../mocks/simulacion.js'
import { RECURSO_GENEROS, recursoLibrosDelGenero } from '../services/biblioteca.js'
import { registrarPeticiones } from '../test/peticiones.js'
import { server } from '../test/servidor.js'
import { avanzar } from '../test/temporizadores.js'
import { TIPOS_ERROR } from '../utils/errores.js'

// Renderiza el hook y guarda cada estado que entrega, para revisar que nunca mostró un error
function renderizarConsulta(recursoInicial) {
  const estados = []
  const resultado = renderHook(
    ({ recurso }) => {
      const estado = useConsulta(recurso)
      estados.push(estado)
      return estado
    },
    { initialProps: { recurso: recursoInicial } },
  )
  return { ...resultado, estados }
}

let consoleError

beforeEach(() => {
  consoleError = jest.spyOn(console, 'error')
})

afterEach(() => {
  // Ninguna prueba del hook debe producir errores de consola (act, rechazos sin manejar...)
  expect(consoleError).not.toHaveBeenCalled()
  jest.restoreAllMocks()
  jest.useRealTimers()
})

describe('useConsulta', () => {
  it('sin recurso no hace ninguna petición y reintentar no hace nada', () => {
    const peticiones = registrarPeticiones(`${API}/generos`)
    const { result } = renderizarConsulta(null)

    act(() => result.current.reintentar())

    expect(result.current).toMatchObject({ datos: undefined, cargando: false, error: null })
    expect(peticiones).toHaveLength(0)
  })

  it('primero indica que carga y después entrega los datos', async () => {
    const { result } = renderizarConsulta(RECURSO_GENEROS)
    expect(result.current).toMatchObject({ datos: undefined, cargando: true, error: null })

    await waitFor(() => expect(result.current.cargando).toBe(false))

    expect(result.current.error).toBeNull()
    expect(result.current.datos.map((genero) => genero.id)).toEqual(generos.map((genero) => genero.id))
  })

  it('una falla entrega el error normalizado; reintentar vuelve a cargar y se recupera', async () => {
    guardarModoSimulacion(MODOS.errorServidor)
    const { result } = renderizarConsulta(RECURSO_GENEROS)
    await waitFor(() => expect(result.current.error).not.toBeNull())
    expect(result.current).toMatchObject({ datos: undefined, cargando: false, error: { tipo: TIPOS_ERROR.servidor } })

    guardarModoSimulacion(MODOS.normal)
    act(() => result.current.reintentar())

    expect(result.current).toMatchObject({ datos: undefined, cargando: true, error: null })
    await waitFor(() => expect(result.current.cargando).toBe(false))
    expect(result.current).toMatchObject({ error: null, datos: expect.any(Array) })
  })

  it('al cambiar de género muestra la carga, no los libros del género anterior', async () => {
    const [primero, segundo] = generos
    const { result, rerender } = renderizarConsulta(recursoLibrosDelGenero(primero.id))
    await waitFor(() => expect(result.current.datos?.genero.id).toBe(primero.id))

    rerender({ recurso: recursoLibrosDelGenero(segundo.id) })

    expect(result.current).toMatchObject({ datos: undefined, cargando: true })
    await waitFor(() => expect(result.current.datos?.genero.id).toBe(segundo.id))
  })

  it('al volver a un género antes de que responda otro, carga de nuevo sin el resultado viejo', async () => {
    const [primero, segundo] = generos
    // El segundo género nunca responde
    server.use(
      http.get(`${API}/libros`, async ({ request }) => {
        if (new URL(request.url).searchParams.get('genero') === segundo.id) await new Promise(() => {})
      }),
    )
    const { result, rerender } = renderizarConsulta(recursoLibrosDelGenero(primero.id))
    await waitFor(() => expect(result.current.datos?.genero.id).toBe(primero.id))

    rerender({ recurso: recursoLibrosDelGenero(segundo.id) })
    rerender({ recurso: recursoLibrosDelGenero(primero.id) })

    expect(result.current).toMatchObject({ datos: undefined, cargando: true, error: null })
    await waitFor(() => expect(result.current.datos?.genero.id).toBe(primero.id))
  })

  it('sin respuesta, al vencer el plazo da "tiempo-agotado" y reintentar se recupera', async () => {
    jest.useFakeTimers()
    guardarModoSimulacion(MODOS.sinRespuesta)
    const { result } = renderizarConsulta(RECURSO_GENEROS)

    await avanzar(TIEMPO_LIMITE_MS)
    expect(result.current).toMatchObject({ cargando: false, error: { tipo: TIPOS_ERROR.tiempoAgotado } })

    guardarModoSimulacion(MODOS.normal)
    act(() => result.current.reintentar())
    expect(result.current.cargando).toBe(true)

    await avanzar(0)
    await waitFor(() => expect(result.current.datos).toHaveLength(generos.length))
  })

  it('un recurso nuevo con la misma ruta no repite la petición', async () => {
    const peticiones = registrarPeticiones(`${API}/libros`)
    const { result, rerender } = renderizarConsulta(recursoLibrosDelGenero(generos[0].id))
    await waitFor(() => expect(result.current.cargando).toBe(false))

    rerender({ recurso: recursoLibrosDelGenero(generos[0].id) })

    expect(result.current.cargando).toBe(false)
    expect(peticiones).toHaveLength(1)
  })

  it('cambiar de género con una consulta en curso la cancela sin mostrar un error', async () => {
    // El primer género nunca responde; el segundo sí
    server.use(
      http.get(`${API}/libros`, async ({ request }) => {
        if (new URL(request.url).searchParams.get('genero') === generos[0].id) {
          await new Promise(() => {})
        }
      }),
    )
    const { result, rerender, estados } = renderizarConsulta(recursoLibrosDelGenero(generos[0].id))

    rerender({ recurso: recursoLibrosDelGenero(generos[1].id) })
    await waitFor(() => expect(result.current.datos?.genero.id).toBe(generos[1].id))

    expect(estados.every((estado) => estado.error === null)).toBe(true)
  })

  it('al desmontar con una consulta en curso no actualiza el estado ni muestra errores', async () => {
    guardarModoSimulacion(MODOS.sinRespuesta)
    const peticiones = registrarPeticiones(`${API}/generos`)
    const { unmount } = renderizarConsulta(RECURSO_GENEROS)
    await waitFor(() => expect(peticiones).toHaveLength(1))

    unmount()

    // La señal de la petición quedó cancelada
    expect(peticiones[0].signal.aborted).toBe(true)
  })

  it('datos inválidos llegan como "datos-incompletos"', async () => {
    server.use(http.get(`${API}/generos`, () => HttpResponse.json({ no: 'es una lista' })))
    const { result } = renderizarConsulta(RECURSO_GENEROS)

    await waitFor(() => expect(result.current.error?.tipo).toBe(TIPOS_ERROR.datosIncompletos))
  })
})
