import {
  fijarFecha,
  HOY,
  librosDelGenero,
  nombreDeGenero,
  nombreDeUsuario,
  prestatariosDelLibro,
  valorDelTermino,
} from '../support/biblioteca.js'
import { LIMITE_LIBROS_POR_GENERO } from '../../src/config/api.js'
import { generos, prestamos } from '../../src/mocks/datos.js'
import { formatearFecha } from '../../src/utils/formato.js'
import { formatearIsbn } from '../../src/utils/isbn.js'
import {
  copiasDelLibro,
  ESTADOS_PRESTAMO,
  estadoPrestamo,
  fechasDelPrestamo,
  prestamosDelLibro,
} from '../../src/utils/prestamos.js'

// Tarjetas del listado por género y detalle de un libro (GraphQL): datos, sinopsis, copias y
// préstamos con sus fechas y estado. Los valores se calculan desde los datos del mock

// Libros que se ven en el listado: los primeros LIMITE_LIBROS_POR_GENERO de cada género por título
const VISIBLES = generos.flatMap((genero) => librosDelGenero(genero.id).slice(0, LIMITE_LIBROS_POR_GENERO))

function estadoDe(prestamo) {
  return estadoPrestamo(fechasDelPrestamo(prestamo, HOY).fechaDevolucion, HOY)
}

// Agotado y que no sea el primero de su género, para comprobar que se revisa su propia tarjeta
const LIBRO_AGOTADO = VISIBLES.find(
  (libro) =>
    copiasDelLibro(libro, prestamos).copiasDisponibles === 0 && librosDelGenero(libro.generoId)[0].id !== libro.id,
)
const LIBRO_SIN_PRESTAMOS = VISIBLES.find((libro) => prestamosDelLibro(prestamos, libro.id).length === 0)
const LIBRO_MIXTO = VISIBLES.find((libro) => {
  const estados = prestamosDelLibro(prestamos, libro.id).map(estadoDe)
  return estados.includes(ESTADOS_PRESTAMO.vigente) && estados.includes(ESTADOS_PRESTAMO.vencido)
})

// Abre el listado del género del libro y devuelve su tarjeta (el article lleva el título como nombre)
function tarjetaDe(libro) {
  cy.visit(`/libros?genero=${libro.generoId}`)
  return cy.findByRole('article', { name: libro.titulo })
}

describe('Libros', () => {
  it('la tarjeta muestra autor, ISBN, copias y quiénes tienen el libro', () => {
    const copias = copiasDelLibro(LIBRO_AGOTADO, prestamos)

    tarjetaDe(LIBRO_AGOTADO).within(() => {
      cy.findByText(LIBRO_AGOTADO.autor).should('be.visible')
      cy.findByText(formatearIsbn(LIBRO_AGOTADO.isbn)).should('be.visible')
      valorDelTermino('Prestadas').should('have.text', String(copias.copiasPrestadas))
      valorDelTermino('Disponibles').should('have.text', `${copias.copiasDisponibles} de ${copias.copiasTotales}`)
      cy.findByText('Sin copias disponibles').should('be.visible')
      for (const nombre of prestatariosDelLibro(LIBRO_AGOTADO.id)) cy.findByText(nombre).should('be.visible')
    })
  })

  it('un libro que nadie tiene prestado lo indica', () => {
    tarjetaDe(LIBRO_SIN_PRESTAMOS).within(() => {
      cy.findByText('Nadie lo tiene prestado ahora.').should('be.visible')
      cy.findByText('Sin copias disponibles').should('not.exist')
    })
  })

  it('"Ver préstamos" abre el detalle con año, sinopsis, copias y cada préstamo con su estado', () => {
    fijarFecha()
    const copias = copiasDelLibro(LIBRO_MIXTO, prestamos)

    tarjetaDe(LIBRO_MIXTO).within(() => {
      cy.findByRole('link', { name: `Ver préstamos de ${LIBRO_MIXTO.titulo}` }).click()
    })

    cy.findByRole('heading', { level: 1, name: LIBRO_MIXTO.titulo }).should('be.visible')
    valorDelTermino('Año de publicación').should('have.text', String(LIBRO_MIXTO.anioPublicacion))
    cy.findByText(formatearIsbn(LIBRO_MIXTO.isbn)).should('be.visible')
    cy.findByRole('region', { name: 'Sinopsis' }).should('contain.text', LIBRO_MIXTO.sinopsis)
    valorDelTermino('Copias en total').should('have.text', String(copias.copiasTotales))
    valorDelTermino('Disponibles').should('have.text', String(copias.copiasDisponibles))

    cy.findByRole('table', { name: 'Préstamos actuales del libro' }).within(() => {
      const propios = prestamosDelLibro(prestamos, LIBRO_MIXTO.id)
      cy.findAllByRole('row').should('have.length', propios.length + 1)
      // Cada fila se encuentra por su texto completo: usuario, fechas y estado, en ese orden
      for (const prestamo of propios) {
        const { fechaPrestamo, fechaDevolucion } = fechasDelPrestamo(prestamo, HOY)
        const estado = estadoDe(prestamo) === ESTADOS_PRESTAMO.vencido ? 'Vencido' : 'Vigente'
        const fila = [nombreDeUsuario(prestamo.usuarioId), formatearFecha(fechaPrestamo), formatearFecha(fechaDevolucion), estado]
        cy.findByRole('row', { name: fila.join(' ') }).should('be.visible')
      }
    })
  })

  it('el género del detalle lleva a los libros de ese género', () => {
    cy.visit(`/libros/${LIBRO_MIXTO.id}`)

    cy.findByRole('link', { name: nombreDeGenero(LIBRO_MIXTO.generoId) }).click()

    cy.location('search').should('eq', `?genero=${LIBRO_MIXTO.generoId}`)
    cy.findByRole('heading', { level: 2, name: nombreDeGenero(LIBRO_MIXTO.generoId) }).should('be.visible')
    cy.findByRole('heading', { level: 3, name: LIBRO_MIXTO.titulo }).should('be.visible')
  })
})
