import { LIMITE_LIBROS_POR_GENERO } from '../../src/config/api.js'
import { NOMBRE_SITIO } from '../../src/config/sitio.js'
import { generos, libros, usuarios } from '../../src/mocks/datos.js'

// Prueba de humo: el sitio carga, las API simuladas REST y GraphQL responden y la navegación
// principal funciona. Los valores esperados salen de los datos del mock
describe('Humo', () => {
  it('carga el inicio, los libros del primer género y los usuarios', () => {
    const [primerGenero] = generos
    const librosDelGenero = libros.filter((libro) => libro.generoId === primerGenero.id)

    cy.visit('/')
    cy.findByRole('heading', { level: 1, name: `Te damos la bienvenida a ${NOMBRE_SITIO}` }).should('be.visible')

    cy.findByRole('navigation', { name: 'Navegación principal' }).findByRole('link', { name: 'Libros' }).click()
    cy.findByRole('heading', { level: 2, name: primerGenero.nombre }).should('be.visible')
    cy.findAllByRole('article').should('have.length', Math.min(librosDelGenero.length, LIMITE_LIBROS_POR_GENERO))

    cy.findByRole('navigation', { name: 'Navegación principal' }).findByRole('link', { name: 'Usuarios' }).click()
    cy.findByRole('heading', { level: 1, name: 'Usuarios y préstamos' }).should('be.visible')
    cy.findAllByRole('heading', { level: 2 }).should('have.length', usuarios.length)
  })
})
