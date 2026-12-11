import { BASE, librosDelGenero } from '../support/biblioteca.js'
import { LIMITE_LIBROS_POR_GENERO } from '../../src/config/api.js'
import { MENSAJES } from '../../src/config/mensajes.js'
import { generos } from '../../src/mocks/datos.js'
import { textoCantidadLibros } from '../../src/utils/biblioteca.js'

// Filtro de libros por género: el género vive en la URL (?genero=) y la API REST entrega como
// máximo LIMITE_LIBROS_POR_GENERO libros por género, con el total real

const [PRIMER_GENERO] = generos
const GENERO_GRANDE = generos.find((genero) => librosDelGenero(genero.id).length > LIMITE_LIBROS_POR_GENERO)
const GENERO_CHICO = generos.find((genero) => librosDelGenero(genero.id).length <= LIMITE_LIBROS_POR_GENERO)

function textoDe(genero) {
  return `${genero.nombre} (${librosDelGenero(genero.id).length})`
}

function opcionDe(genero) {
  return cy.findByRole('radio', { name: textoDe(genero) })
}

// Revisa que se muestren los libros del género en el orden del listado
function verificarLibros(genero) {
  const todos = librosDelGenero(genero.id)
  const mostrados = todos.slice(0, LIMITE_LIBROS_POR_GENERO)

  cy.findByRole('heading', { level: 2, name: genero.nombre }).should('be.visible')
  cy.findByText(textoCantidadLibros(mostrados.length, todos.length)).should('be.visible')
  cy.findAllByRole('heading', { level: 3 }).should(($titulos) => {
    expect($titulos.toArray().map((titulo) => titulo.textContent)).to.deep.eq(mostrados.map((libro) => libro.titulo))
  })
  opcionDe(genero).should('be.checked')
}

describe('Filtro por género', () => {
  it('sin género en la URL marca el primero y muestra sus libros', () => {
    cy.visit('/libros')

    cy.findByRole('group', { name: 'Género literario' }).within(() => {
      cy.findAllByRole('radio').should('have.length', generos.length)
    })
    verificarLibros(PRIMER_GENERO)
  })

  it(`un género con más de ${LIMITE_LIBROS_POR_GENERO} libros muestra solo ${LIMITE_LIBROS_POR_GENERO} y el total`, () => {
    cy.visit(`/libros?genero=${GENERO_GRANDE.id}`)

    verificarLibros(GENERO_GRANDE)
    cy.findAllByRole('article').should('have.length', LIMITE_LIBROS_POR_GENERO)
  })

  it('elegir un género cambia la URL y los libros, y se mantiene al recargar', () => {
    cy.visit('/libros')
    verificarLibros(PRIMER_GENERO)

    // Se hace clic en la etiqueta visible, como el usuario (el radio está oculto visualmente)
    cy.findByText(textoDe(GENERO_CHICO)).click()

    cy.location('search').should('eq', `?genero=${GENERO_CHICO.id}`)
    verificarLibros(GENERO_CHICO)

    cy.reload()
    verificarLibros(GENERO_CHICO)
  })

  it('un género inexistente se informa como no encontrado y permite volver a los géneros', () => {
    cy.visit('/libros?genero=terror')

    cy.findByRole('alert').within(() => {
      cy.findByText('No encontrado').should('be.visible')
      cy.findByText(MENSAJES.generoInexistente('terror')).should('be.visible')
      // Reintentar no arregla un género que no existe
      cy.findByRole('button', { name: 'Reintentar' }).should('not.exist')
      cy.findByRole('link', { name: 'Ver los géneros disponibles' }).click()
    })

    cy.location('pathname').should('eq', `${BASE}libros`)
    verificarLibros(PRIMER_GENERO)
  })
})
