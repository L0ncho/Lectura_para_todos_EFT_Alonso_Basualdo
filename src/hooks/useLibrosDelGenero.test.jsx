import { renderHook, waitFor } from '@testing-library/react'
import { useLibrosDelGenero } from './useLibrosDelGenero.js'
import { LIMITE_LIBROS_POR_GENERO } from '../config/api.js'
import { generos, libros } from '../mocks/datos.js'

function totalDelGenero(generoId) {
  return libros.filter((libro) => libro.generoId === generoId).length
}

describe('useLibrosDelGenero', () => {
  it('carga como máximo 10 libros del género, con el total real', async () => {
    const grande = generos.find((genero) => totalDelGenero(genero.id) > LIMITE_LIBROS_POR_GENERO)
    const { result } = renderHook(() => useLibrosDelGenero(grande.id))

    await waitFor(() => expect(result.current.cargando).toBe(false))

    expect(result.current.datos.libros).toHaveLength(LIMITE_LIBROS_POR_GENERO)
    expect(result.current.datos.total).toBe(totalDelGenero(grande.id))
  })

  it('sin género no consulta', () => {
    const { result } = renderHook(() => useLibrosDelGenero(null))
    expect(result.current).toMatchObject({ datos: undefined, cargando: false, error: null })
  })
})
