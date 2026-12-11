import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { http, HttpResponse } from 'msw'
import { MemoryRouter } from 'react-router'
import App from './App.jsx'
import { generos } from './mocks/datos.js'
import { API } from './mocks/handlers.js'
import { server } from './test/servidor.js'

function renderizarEn(ruta) {
  return render(
    <MemoryRouter initialEntries={[ruta]}>
      <App />
    </MemoryRouter>,
  )
}

describe('App', () => {
  it('muestra el inicio y navega a los géneros', async () => {
    const usuario = userEvent.setup()
    renderizarEn('/')

    expect(screen.getByRole('heading', { name: 'Lecturas para Todos' })).toBeInTheDocument()

    await usuario.click(screen.getByRole('link', { name: 'Géneros' }))

    expect(screen.getByRole('heading', { name: 'Géneros' })).toBeInTheDocument()
    expect(await screen.findAllByRole('listitem')).toHaveLength(generos.length)
  })

  it('lista los géneros que entrega la API', async () => {
    renderizarEn('/generos')

    const elementos = await screen.findAllByRole('listitem')
    expect(elementos.map((elemento) => elemento.textContent)).toEqual(generos.map((genero) => genero.nombre))
  })

  it('avisa cuando la API responde con error', async () => {
    server.use(http.get(`${API}/generos`, () => new HttpResponse(null, { status: 500 })))
    renderizarEn('/generos')

    expect(await screen.findByRole('alert')).toHaveTextContent('No se pudieron cargar los géneros.')
  })
})
