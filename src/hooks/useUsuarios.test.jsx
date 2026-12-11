import { renderHook, waitFor } from '@testing-library/react'
import { useUsuarios } from './useUsuarios.js'
import { usuarios } from '../mocks/datos.js'
import { guardarModoSimulacion, MODOS } from '../mocks/simulacion.js'
import { envolverConApollo } from '../test/apollo.jsx'
import { TIPOS_ERROR } from '../utils/errores.js'
import { ordenarPor } from '../utils/prestamos.js'

function renderizarUsuarios() {
  const { wrapper } = envolverConApollo()
  return renderHook(() => useUsuarios(), { wrapper })
}

describe('useUsuarios', () => {
  it('carga a todos los usuarios, por nombre', async () => {
    const { result } = renderizarUsuarios()
    expect(result.current.cargando).toBe(true)

    await waitFor(() => expect(result.current.cargando).toBe(false))

    expect(result.current.datos.map((usuario) => usuario.nombre)).toEqual(
      ordenarPor(usuarios, 'nombre').map((usuario) => usuario.nombre),
    )
  })

  it('una falla del servidor entrega el error normalizado', async () => {
    guardarModoSimulacion(MODOS.errorServidor)
    const { result } = renderizarUsuarios()

    await waitFor(() => expect(result.current.error?.tipo).toBe(TIPOS_ERROR.servidor))
    expect(result.current.datos).toBeUndefined()
  })
})
