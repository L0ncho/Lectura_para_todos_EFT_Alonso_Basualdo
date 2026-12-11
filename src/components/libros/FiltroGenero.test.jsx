import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import FiltroGenero from './FiltroGenero.jsx'

const GENEROS = [
  { id: 'novela', nombre: 'Novela', totalLibros: 9 },
  { id: 'poesia', nombre: 'Poesía', totalLibros: 1 },
]

describe('FiltroGenero', () => {
  it('marca el género elegido y avisa el que se elige', async () => {
    const usuario = userEvent.setup()
    const onCambiar = jest.fn()
    render(<FiltroGenero generos={GENEROS} generoId="novela" onCambiar={onCambiar} />)

    expect(screen.getByRole('group', { name: 'Género literario' })).toBeInTheDocument()
    expect(screen.getByRole('radio', { name: 'Novela (9)' })).toBeChecked()

    await usuario.click(screen.getByRole('radio', { name: 'Poesía (1)' }))

    expect(onCambiar).toHaveBeenCalledWith('poesia')
  })

  it('se recorre con las flechas del teclado', async () => {
    const usuario = userEvent.setup()
    const onCambiar = jest.fn()
    render(<FiltroGenero generos={GENEROS} generoId="novela" onCambiar={onCambiar} />)

    await usuario.tab()
    expect(screen.getByRole('radio', { name: 'Novela (9)' })).toHaveFocus()
    await usuario.keyboard('{ArrowRight}')

    expect(onCambiar).toHaveBeenCalledWith('poesia')
  })

  it('con un género desconocido ninguna opción queda marcada', () => {
    render(<FiltroGenero generos={GENEROS} generoId="terror" onCambiar={jest.fn()} />)
    expect(screen.getAllByRole('radio').some((radio) => radio.checked)).toBe(false)
  })
})
