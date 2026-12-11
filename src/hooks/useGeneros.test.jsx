import { renderHook, waitFor } from '@testing-library/react'
import { useGeneros } from './useGeneros.js'
import { generos } from '../mocks/datos.js'

describe('useGeneros', () => {
  it('carga los géneros de la API', async () => {
    const { result } = renderHook(() => useGeneros())

    await waitFor(() => expect(result.current.cargando).toBe(false))

    expect(result.current.datos.map((genero) => genero.nombre)).toEqual(generos.map((genero) => genero.nombre))
  })
})
