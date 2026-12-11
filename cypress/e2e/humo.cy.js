import { generos } from '../../src/mocks/datos.js'

// Prueba de humo: el sitio carga, la API simulada responde y la navegación funciona
describe('Humo', () => {
  it('carga el inicio y muestra los géneros de la API simulada', () => {
    cy.visit('/')
    cy.findByRole('heading', { name: 'Lecturas para Todos' }).should('be.visible')

    cy.findByRole('link', { name: 'Géneros' }).click()

    cy.findByRole('heading', { name: 'Géneros' }).should('be.visible')
    cy.findAllByRole('listitem').should('have.length', generos.length)
  })
})
