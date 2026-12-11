import { irDesdeElMenu, librosDelGenero } from '../support/biblioteca.js'
import { LIMITE_LIBROS_POR_GENERO } from '../../src/config/api.js'
import { NOMBRE_SITIO } from '../../src/config/sitio.js'
import { generos, usuarios } from '../../src/mocks/datos.js'

// Prueba de humo: el sitio carga, las API simuladas REST y GraphQL responden y la navegación
// principal funciona. Los valores esperados salen de los datos del mock
describe('Humo', () => {
  it('carga el inicio, los libros del primer género y los usuarios', () => {
    const [primerGenero] = generos

    cy.visit('/')
    cy.findByRole('heading', { level: 1, name: `Te damos la bienvenida a ${NOMBRE_SITIO}` }).should('be.visible')

    irDesdeElMenu('Libros')
    cy.findByRole('heading', { level: 2, name: primerGenero.nombre }).should('be.visible')
    cy.findAllByRole('article').should(
      'have.length',
      Math.min(librosDelGenero(primerGenero.id).length, LIMITE_LIBROS_POR_GENERO),
    )

    irDesdeElMenu('Usuarios')
    cy.findByRole('heading', { level: 1, name: 'Usuarios y préstamos' }).should('be.visible')
    cy.findAllByRole('heading', { level: 2 }).should('have.length', usuarios.length)
  })
})
