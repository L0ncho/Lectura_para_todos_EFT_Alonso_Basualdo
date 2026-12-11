import { BASE, elegirSimulacion, irDesdeElMenu, librosDelGenero } from '../support/biblioteca.js'
import { LIMITE_LIBROS_POR_GENERO } from '../../src/config/api.js'
import { MENSAJES } from '../../src/config/mensajes.js'
import { DEMORAS_NAVEGADOR } from '../../src/mocks/red.js'
import { generos, usuarios } from '../../src/mocks/datos.js'

// Fallas de la API activadas desde el selector "Simulación de la API" del pie, como lo haría el
// usuario: el Service Worker de MSW responde el 500, corta la conexión o demora la respuesta en el
// navegador real. El tiempo agotado ("Sin respuesta", 15 s) y los datos incompletos se prueban en
// Jest. No se registra ningún manejador de uncaught:exception: Cypress hace fallar la prueba ante
// cualquier error sin capturar de la aplicación, así que pasar estas pruebas también comprueba que
// las fallas se manejan

const [PRIMER_GENERO] = generos

describe('Fallas de la API simulada', () => {
  it('REST: muestra el error del servidor y se recupera con Reintentar sin salir de la página', () => {
    cy.visit('/')
    elegirSimulacion('Error del servidor (500)')
    irDesdeElMenu('Libros')

    // Fallan los géneros y, con ellos, no hay género que consultar
    cy.findByRole('alert').within(() => {
      cy.findByText('Error del servidor').should('be.visible')
      cy.findByText(MENSAJES.servidor).should('be.visible')
      cy.findByRole('link', { name: 'Volver al inicio' }).should('be.visible')
    })

    elegirSimulacion('Normal')
    cy.findByRole('button', { name: 'Reintentar' }).click()

    cy.findByRole('alert').should('not.exist')
    cy.findByRole('heading', { level: 2, name: PRIMER_GENERO.nombre }).should('be.visible')
    cy.findAllByRole('article').should(
      'have.length',
      Math.min(librosDelGenero(PRIMER_GENERO.id).length, LIMITE_LIBROS_POR_GENERO),
    )
    cy.location('pathname').should('eq', `${BASE}libros`)
  })

  it('GraphQL: informa la falta de conexión en Usuarios y se recupera con Reintentar', () => {
    cy.visit('/')
    elegirSimulacion('Sin conexión')
    irDesdeElMenu('Usuarios')

    cy.findByRole('alert').within(() => {
      cy.findByText('Sin conexión').should('be.visible')
      cy.findByText(MENSAJES.red).should('be.visible')
    })

    elegirSimulacion('Normal')
    cy.findByRole('button', { name: 'Reintentar' }).click()

    cy.findByRole('alert').should('not.exist')
    cy.findAllByRole('heading', { level: 2 }).should('have.length', usuarios.length)
  })

  it('con la respuesta lenta muestra la carga y luego los libros', () => {
    const genero = generos[1]
    cy.visit('/')
    elegirSimulacion('Respuesta lenta (4 s)')

    // Al entrar por la dirección la página se carga de nuevo; el modo sigue guardado en sessionStorage
    cy.visit(`/libros?genero=${genero.id}`)
    cy.findByRole('option', { name: 'Respuesta lenta (4 s)', selected: true }).should('exist')

    // Que la demora sea de 4 s se prueba en Jest con temporizadores falsos; aquí se comprueba que la
    // página muestra la carga y que la respuesta lenta no agota el tiempo límite
    cy.findByText('Cargando libros…').should('be.visible')
    // La respuesta lenta supera la espera por defecto de Cypress (4 s): se le da un margen
    cy.findByRole('heading', { level: 2, name: genero.nombre }, { timeout: DEMORAS_NAVEGADOR.lenta * 2 }).should(
      'be.visible',
    )
    cy.findAllByRole('article').should('have.length', Math.min(librosDelGenero(genero.id).length, LIMITE_LIBROS_POR_GENERO))
    cy.findByText('Cargando libros…').should('not.exist')
  })
})
