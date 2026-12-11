import { screen } from '@testing-library/react'
import { registrarPeticiones } from './peticiones.js'
import { ESPERA, renderizarRuta } from './renderizar.jsx'
import { server } from './servidor.js'
import { ESLOGAN, NOMBRE_SITIO } from '../config/sitio.js'
import { libros } from '../mocks/datos.js'
import { ENDPOINT_GRAPHQL } from '../mocks/handlers.js'

// Pruebas de humo de la base de pruebas: Testing Library, el enrutador con sus páginas diferidas,
// el cliente Apollo de la aplicación y la API simulada (MSW) funcionando juntos

let peticiones

beforeEach(() => {
  peticiones = []
  server.events.on('request:start', ({ request }) => peticiones.push(request))
})

describe('Humo', () => {
  it('la ruta "/" muestra la página de inicio dentro del Layout, sin consultar la API', async () => {
    renderizarRuta('/')

    expect(
      await screen.findByRole('heading', { level: 1, name: `Te damos la bienvenida a ${NOMBRE_SITIO}` }, ESPERA),
    ).toBeInTheDocument()
    expect(screen.getByRole('navigation', { name: 'Navegación principal' })).toBeInTheDocument()
    expect(screen.getByRole('link', { name: 'Inicio' })).toHaveAttribute('aria-current', 'page')
    expect(screen.getAllByText(ESLOGAN).length).toBeGreaterThan(0)
    expect(peticiones).toHaveLength(0)
  })

  it('la ruta "/libros/1" muestra el libro que entrega la API GraphQL simulada', async () => {
    const graphql = registrarPeticiones(ENDPOINT_GRAPHQL)
    renderizarRuta('/libros/1')

    // El título solo llega por GraphQL: el h1 lo muestra cuando Apollo recibe la respuesta
    const libro = libros.find((item) => item.id === 1)
    expect(await screen.findByRole('heading', { level: 1, name: libro.titulo }, ESPERA)).toBeInTheDocument()
    expect(screen.getByRole('heading', { level: 2, name: 'Préstamos actuales' })).toBeInTheDocument()
    expect(peticiones).toHaveLength(1)
    expect(graphql).toHaveLength(1)
  })
})
