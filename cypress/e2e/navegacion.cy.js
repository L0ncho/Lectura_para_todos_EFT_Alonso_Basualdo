import { BASE, irDesdeElMenu, librosDelGenero } from '../support/biblioteca.js'
import { MENSAJES } from '../../src/config/mensajes.js'
import { NOMBRE_SITIO } from '../../src/config/sitio.js'
import { generos } from '../../src/mocks/datos.js'

// Rutas abiertas directamente en la barra de direcciones, recarga, menú y botón Volver en el
// navegador real, con el build servido por vite preview como en GitHub Pages

const [PRIMER_GENERO] = generos
const [PRIMER_LIBRO] = librosDelGenero(PRIMER_GENERO.id)

function verificarLibroNoEncontrado(mensaje) {
  cy.findByRole('heading', { level: 1, name: 'Libro no encontrado' }).should('be.visible')
  cy.findByRole('alert').within(() => {
    cy.findByText('No encontrado').should('be.visible')
    cy.findByText(mensaje).should('be.visible')
    cy.findByRole('link', { name: 'Ver los libros por género' }).should('be.visible')
    // Reintentar no arregla un libro que no existe
    cy.findByRole('button', { name: 'Reintentar' }).should('not.exist')
  })
}

describe('Rutas y navegación', () => {
  it('el menú lleva a cada página y marca la actual', () => {
    cy.visit('/')
    cy.findByRole('heading', { level: 1, name: `Te damos la bienvenida a ${NOMBRE_SITIO}` }).should('be.visible')

    irDesdeElMenu('Libros')
    cy.findByRole('heading', { level: 1, name: 'Libros por género' }).should('be.visible')
    cy.findByRole('navigation', { name: 'Navegación principal' })
      .findByRole('link', { name: 'Libros' })
      .should('have.attr', 'aria-current', 'page')
    cy.title().should('eq', `Libros por género · ${NOMBRE_SITIO}`)

    irDesdeElMenu('Usuarios')
    cy.findByRole('heading', { level: 1, name: 'Usuarios y préstamos' }).should('be.visible')
    cy.location('pathname').should('eq', `${BASE}usuarios`)

    irDesdeElMenu('Inicio')
    cy.location('pathname').should('eq', BASE)
  })

  it('desde el inicio llega a un libro, y Volver regresa al listado del género', () => {
    cy.visit('/')
    cy.findByRole('link', { name: 'Ver libros por género' }).click()
    cy.findByRole('article', { name: PRIMER_LIBRO.titulo })
      .findByRole('link', { name: `Ver préstamos de ${PRIMER_LIBRO.titulo}` })
      .click()

    cy.findByRole('heading', { level: 1, name: PRIMER_LIBRO.titulo }).should('be.visible')
    cy.location('pathname').should('eq', `${BASE}libros/${PRIMER_LIBRO.id}`)
    cy.title().should('eq', `${PRIMER_LIBRO.titulo} · ${NOMBRE_SITIO}`)

    cy.findByRole('button', { name: 'Volver' }).click()

    cy.location('pathname').should('eq', `${BASE}libros`)
    cy.findByRole('heading', { level: 2, name: PRIMER_GENERO.nombre }).should('be.visible')
  })

  it('carga un libro al entrar directo y al recargar, y Volver lleva a los libros', () => {
    cy.visit(`/libros/${PRIMER_LIBRO.id}`)
    cy.findByRole('heading', { level: 1, name: PRIMER_LIBRO.titulo }).should('be.visible')

    cy.reload()
    cy.findByRole('heading', { level: 1, name: PRIMER_LIBRO.titulo }).should('be.visible')

    // Sin historial dentro del sitio, Volver usa la ruta de respaldo
    cy.findByRole('button', { name: 'Volver' }).click()

    cy.location('pathname').should('eq', `${BASE}libros`)
    cy.findByRole('heading', { level: 1, name: 'Libros por género' }).should('be.visible')
  })

  it('un libro inexistente o con un id inválido se informa como no encontrado, sin Reintentar', () => {
    // Inexistente: la API GraphQL responde NOT_FOUND
    cy.visit('/libros/999')
    verificarLibroNoEncontrado(MENSAJES.libroInexistente('999'))

    // Inválido: no se consulta la API y se informa igual
    cy.visit('/libros/abc')
    verificarLibroNoEncontrado(MENSAJES.libroIdInvalido('abc'))
  })

  it('muestra la página no encontrada y vuelve al inicio', () => {
    cy.visit('/cualquier-ruta')
    cy.findByRole('heading', { level: 1, name: 'Página no encontrada' }).should('be.visible')

    cy.findByRole('link', { name: 'Ir al inicio' }).click()

    cy.findByRole('heading', { level: 1, name: `Te damos la bienvenida a ${NOMBRE_SITIO}` }).should('be.visible')
    cy.location('pathname').should('eq', BASE)
  })
})
