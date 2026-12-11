import { act, renderHook, waitFor } from '@testing-library/react'
import { useDetalleLibro } from './useDetalleLibro.js'
import { MENSAJES } from '../config/mensajes.js'
import { libros, prestamos } from '../mocks/datos.js'
import { ENDPOINT_GRAPHQL } from '../mocks/handlers.js'
import { guardarModoSimulacion, MODOS } from '../mocks/simulacion.js'
import { envolverConApollo } from '../test/apollo.jsx'
import { registrarPeticiones } from '../test/peticiones.js'
import { TIPOS_ERROR } from '../utils/errores.js'
import { copiasDelLibro } from '../utils/prestamos.js'

// Hook del detalle GraphQL con el cliente Apollo real y el handler GraphQL real (msw/node)

const [PRIMERO, SEGUNDO] = libros

// Renderiza el hook y guarda cada estado que entrega, para revisar los estados intermedios
function renderizarDetalle(libroId) {
  const { wrapper } = envolverConApollo()
  const estados = []
  const resultado = renderHook(
    ({ id }) => {
      const estado = useDetalleLibro(id)
      estados.push(estado)
      return estado
    },
    { wrapper, initialProps: { id: libroId } },
  )
  return { ...resultado, estados }
}

let consoleError

beforeEach(() => {
  consoleError = jest.spyOn(console, 'error')
})

afterEach(() => {
  expect(consoleError).not.toHaveBeenCalled()
  jest.restoreAllMocks()
})

describe('useDetalleLibro', () => {
  it('carga el libro con sus copias calculadas', async () => {
    const { result } = renderizarDetalle(String(PRIMERO.id))
    expect(result.current).toMatchObject({ datos: undefined, cargando: true, error: null })

    await waitFor(() => expect(result.current.cargando).toBe(false))

    expect(result.current.error).toBeNull()
    expect(result.current.datos).toMatchObject({
      id: PRIMERO.id,
      titulo: PRIMERO.titulo,
      ...copiasDelLibro(PRIMERO, prestamos),
    })
  })

  it('al cambiar de id carga el otro libro sin mostrar el anterior', async () => {
    const { result, rerender } = renderizarDetalle(String(PRIMERO.id))
    await waitFor(() => expect(result.current.datos?.id).toBe(PRIMERO.id))

    rerender({ id: String(SEGUNDO.id) })

    expect(result.current).toMatchObject({ datos: undefined, cargando: true, error: null })
    await waitFor(() => expect(result.current.datos?.id).toBe(SEGUNDO.id))
    expect(result.current.error).toBeNull()
  })

  it('con un id inválido no consulta y lo informa como no encontrado', async () => {
    const peticiones = registrarPeticiones(ENDPOINT_GRAPHQL)
    const { result } = renderizarDetalle('abc')

    expect(result.current).toMatchObject({
      datos: undefined,
      cargando: false,
      error: { tipo: TIPOS_ERROR.noEncontrado, mensaje: MENSAJES.libroIdInvalido('abc') },
    })
    act(() => result.current.reintentar())
    expect(peticiones).toHaveLength(0)
  })

  it('un libro inexistente queda como "no-encontrado"', async () => {
    const { result } = renderizarDetalle('999')

    await waitFor(() => expect(result.current.error).not.toBeNull())
    expect(result.current).toMatchObject({
      datos: undefined,
      cargando: false,
      error: { tipo: TIPOS_ERROR.noEncontrado, mensaje: MENSAJES.libroInexistente('999') },
    })
  })

  it('tras una falla, reintentar vuelve a consultar y se recupera', async () => {
    guardarModoSimulacion(MODOS.errorServidor)
    const peticiones = registrarPeticiones(ENDPOINT_GRAPHQL)
    const { result, estados } = renderizarDetalle(String(PRIMERO.id))
    await waitFor(() => expect(result.current.error?.tipo).toBe(TIPOS_ERROR.servidor))
    const antesDeReintentar = estados.length

    guardarModoSimulacion(MODOS.normal)
    act(() => result.current.reintentar())

    await waitFor(() => expect(result.current.datos?.id).toBe(PRIMERO.id))
    // Entre el error y los datos se mostró la carga, sin el error anterior
    expect(estados.slice(antesDeReintentar)).toContainEqual(
      expect.objectContaining({ datos: undefined, cargando: true, error: null }),
    )
    expect(result.current).toMatchObject({ cargando: false, error: null })
    expect(peticiones).toHaveLength(2)
  })

  it('un reintento que vuelve a fallar entrega el error sin rechazos sin manejar', async () => {
    guardarModoSimulacion(MODOS.sinConexion)
    const peticiones = registrarPeticiones(ENDPOINT_GRAPHQL)
    const { result } = renderizarDetalle(String(PRIMERO.id))
    await waitFor(() => expect(result.current.error?.tipo).toBe(TIPOS_ERROR.red))

    act(() => result.current.reintentar())

    await waitFor(() => expect(peticiones).toHaveLength(2))
    await waitFor(() => expect(result.current).toMatchObject({ cargando: false, error: { tipo: TIPOS_ERROR.red } }))
  })
})
