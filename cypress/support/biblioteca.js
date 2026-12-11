// Utilidades de las pruebas E2E: valores esperados calculados desde los datos de la API simulada
// y las utilidades de la aplicación (nunca escritos a mano), y acciones repetidas como el usuario
import { generos, libros, prestamos, usuarios } from '../../src/mocks/datos.js'
import { ordenarPor, prestamosDelLibro } from '../../src/utils/prestamos.js'

// Ruta de la base del sitio, tomada de baseUrl para no repetirla
export const BASE = new URL(Cypress.config('baseUrl')).pathname

// Día fijo de las pruebas que revisan fechas y estados de préstamos (ver fijarFecha)
export const HOY = '2026-12-10'

// Fija solo la fecha (Date) en el navegador antes de cargar la página. Los temporizadores siguen
// corriendo: las demoras del mock y el tiempo límite funcionan igual. Las fechas de los préstamos se
// calculan desde hoy; con la fecha fija, las que muestra la página coinciden con las que calcula la
// prueba con HOY, aunque la prueba cruce la medianoche
export function fijarFecha() {
  cy.clock(new Date(`${HOY}T12:00:00`).getTime(), ['Date'])
}

// Libros de un género en el orden del listado (por título)
export function librosDelGenero(generoId) {
  return ordenarPor(
    libros.filter((libro) => libro.generoId === generoId),
    'titulo',
  )
}

export function nombreDeGenero(generoId) {
  return generos.find((genero) => genero.id === generoId).nombre
}

export function nombreDeUsuario(usuarioId) {
  return usuarios.find((usuario) => usuario.id === usuarioId).nombre
}

// Nombres de quienes tienen el libro en préstamo, en el orden de la API
export function prestatariosDelLibro(libroId) {
  return prestamosDelLibro(prestamos, libroId).map((prestamo) => nombreDeUsuario(prestamo.usuarioId))
}

// Elige un modo del selector "Simulación de la API" del pie por su texto visible. El modo se guarda
// en sessionStorage y aplica desde la siguiente petición, sin recargar
export function elegirSimulacion(opcion) {
  cy.findByLabelText('Simulación de la API').select(opcion)
  cy.findByRole('option', { name: opcion, selected: true }).should('exist')
}

// Enlace del menú principal
export function irDesdeElMenu(texto) {
  cy.findByRole('navigation', { name: 'Navegación principal' }).findByRole('link', { name: texto }).click()
}

// Valor (dd, rol "definition") de un término (dt, rol "term") de las listas de datos, dentro del
// elemento actual (usar dentro de within). Empareja términos y definiciones por su posición
export function valorDelTermino(termino) {
  return cy.findAllByRole('term').then(($terminos) => {
    const indice = $terminos.toArray().findIndex((elemento) => elemento.textContent === termino)
    expect(indice, `término «${termino}»`).to.be.greaterThan(-1)
    return cy.findAllByRole('definition').eq(indice)
  })
}
