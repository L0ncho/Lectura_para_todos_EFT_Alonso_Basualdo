import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter, Route, Routes } from 'react-router'
import { useVolver } from './useVolver.js'

// Página con el botón Volver; la ruta de respaldo es la portada
function Detalle() {
  const volver = useVolver('/')
  return (
    <button type="button" onClick={volver}>
      Volver
    </button>
  )
}

function renderizarRutas(entradas) {
  render(
    <MemoryRouter initialEntries={entradas} initialIndex={entradas.length - 1}>
      <Routes>
        <Route path="/" element={<h1>Portada</h1>} />
        <Route path="/libros" element={<h1>Libros</h1>} />
        <Route path="/libros/:id" element={<Detalle />} />
      </Routes>
    </MemoryRouter>,
  )
  return userEvent.setup()
}

describe('useVolver', () => {
  it('con historial dentro del sitio vuelve a la página anterior', async () => {
    const usuario = renderizarRutas(['/libros', '/libros/1'])

    await usuario.click(screen.getByRole('button', { name: 'Volver' }))

    expect(screen.getByRole('heading', { level: 1, name: 'Libros' })).toBeInTheDocument()
  })

  it('sin historial (entrada directa) va a la ruta de respaldo', async () => {
    const usuario = renderizarRutas(['/libros/1'])

    await usuario.click(screen.getByRole('button', { name: 'Volver' }))

    expect(screen.getByRole('heading', { level: 1, name: 'Portada' })).toBeInTheDocument()
  })
})
