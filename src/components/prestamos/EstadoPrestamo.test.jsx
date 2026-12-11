import { render, screen } from '@testing-library/react'
import EstadoPrestamo from './EstadoPrestamo.jsx'

const HOY = '2026-12-10'

describe('EstadoPrestamo', () => {
  it.each([
    ['2026-12-09', 'Vencido'],
    [HOY, 'Vigente'],
    ['2026-12-24', 'Vigente'],
  ])('con devolución el %s muestra "%s"', (fechaDevolucion, texto) => {
    render(<EstadoPrestamo fechaDevolucion={fechaDevolucion} hoy={HOY} />)
    expect(screen.getByText(texto)).toBeInTheDocument()
  })
})
