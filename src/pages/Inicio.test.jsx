import { screen } from '@testing-library/react'
import { NOMBRE_SITIO } from '../config/sitio.js'
import { ESPERA, renderizarRuta } from '../test/renderizar.jsx'

describe('Inicio', () => {
  it.each([
    ['Ver libros por género', 'Libros por género'],
    ['Ver usuarios y préstamos', 'Usuarios y préstamos'],
  ])('el enlace "%s" lleva a la página "%s"', async (enlace, titulo) => {
    const { usuario } = renderizarRuta('/')
    await screen.findByRole('heading', { level: 1, name: `Te damos la bienvenida a ${NOMBRE_SITIO}` }, ESPERA)

    await usuario.click(screen.getByRole('link', { name: enlace }))

    expect(await screen.findByRole('heading', { level: 1, name: titulo }, ESPERA)).toBeInTheDocument()
    // Las consultas de la página terminan antes de cerrar la prueba
    await screen.findAllByRole('article', {}, ESPERA)
  })
})
