import { fijarFecha, HOY, irDesdeElMenu, valorDelTermino } from '../support/biblioteca.js'
import { libros, prestamos, usuarios } from '../../src/mocks/datos.js'
import { formatearCantidad, formatearFecha } from '../../src/utils/formato.js'
import { formatearIsbn } from '../../src/utils/isbn.js'
import {
  ESTADOS_PRESTAMO,
  estadoPrestamo,
  fechasDelPrestamo,
  ordenarPor,
  prestamosDelUsuario,
} from '../../src/utils/prestamos.js'

// Usuarios con sus préstamos (GraphQL): resumen, orden, tabla de cada usuario y enlace al libro.
// Fecha fija: las fechas de los préstamos se calculan desde hoy y la prueba las calcula con HOY

function estadoDe(prestamo) {
  return estadoPrestamo(fechasDelPrestamo(prestamo, HOY).fechaDevolucion, HOY)
}

const USUARIO_CON_PRESTAMOS = usuarios.find((usuario) => prestamosDelUsuario(prestamos, usuario.id).length > 1)
const USUARIO_SIN_PRESTAMOS = usuarios.find((usuario) => prestamosDelUsuario(prestamos, usuario.id).length === 0)

function libroDe(prestamo) {
  return libros.find((libro) => libro.id === prestamo.libroId)
}

describe('Usuarios', () => {
  beforeEach(() => {
    fijarFecha()
    cy.visit('/')
    irDesdeElMenu('Usuarios')
    cy.findByRole('heading', { level: 1, name: 'Usuarios y préstamos' }).should('be.visible')
  })

  it('muestra el resumen y a los usuarios ordenados por nombre', () => {
    const vencidos = prestamos.filter((prestamo) => estadoDe(prestamo) === ESTADOS_PRESTAMO.vencido).length

    valorDelTermino('Usuarios').should('have.text', String(usuarios.length))
    valorDelTermino('Libros prestados').should('have.text', String(prestamos.length))
    valorDelTermino('Préstamos vencidos').should('have.text', String(vencidos))

    cy.findAllByRole('heading', { level: 2 }).should(($nombres) => {
      expect($nombres.toArray().map((nombre) => nombre.textContent)).to.deep.eq(
        ordenarPor(usuarios, 'nombre').map((usuario) => usuario.nombre),
      )
    })
  })

  it('cada préstamo del usuario muestra el libro, su autor e ISBN, las fechas y el estado', () => {
    const propios = prestamosDelUsuario(prestamos, USUARIO_CON_PRESTAMOS.id)

    cy.findByRole('article', { name: USUARIO_CON_PRESTAMOS.nombre }).within(() => {
      cy.findByText(`${formatearCantidad(propios.length, 'libro', 'libros')} en préstamo`).should('be.visible')
      cy.findAllByRole('row').should('have.length', propios.length + 1)
      // Cada fila se encuentra por su texto completo, en el orden de las columnas
      for (const prestamo of propios) {
        const libro = libroDe(prestamo)
        const { fechaPrestamo, fechaDevolucion } = fechasDelPrestamo(prestamo, HOY)
        const fila = [
          libro.titulo,
          libro.autor,
          formatearIsbn(libro.isbn),
          formatearFecha(fechaPrestamo),
          formatearFecha(fechaDevolucion),
          estadoDe(prestamo) === ESTADOS_PRESTAMO.vencido ? 'Vencido' : 'Vigente',
        ]
        cy.findByRole('row', { name: fila.join(' ') }).should('exist')
      }
    })
  })

  it('un usuario sin préstamos lo indica', () => {
    cy.findByRole('article', { name: USUARIO_SIN_PRESTAMOS.nombre }).within(() => {
      cy.findByText('Sin libros en préstamo').should('be.visible')
      cy.findByRole('table').should('not.exist')
    })
  })

  it('el título de un libro lleva a su detalle', () => {
    const libro = libroDe(prestamosDelUsuario(prestamos, USUARIO_CON_PRESTAMOS.id)[0])

    cy.findByRole('article', { name: USUARIO_CON_PRESTAMOS.nombre })
      .findByRole('link', { name: libro.titulo })
      .click()

    cy.findByRole('heading', { level: 1, name: libro.titulo }).should('be.visible')
    cy.findByRole('table', { name: 'Préstamos actuales del libro' })
      .findByRole('rowheader', { name: USUARIO_CON_PRESTAMOS.nombre })
      .should('be.visible')
  })
})
