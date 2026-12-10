// Parte del navegador de la cobertura E2E: envía a Node (tarea guardarCobertura, cypress/cobertura.js)
// los contadores que el build instrumentado acumula en window.__coverage__.
// Se envían al terminar cada prueba y también antes de que la página se descargue (cy.visit o
// cy.reload a mitad de una prueba): al cargar otra página los contadores empiezan de cero

let ventanaActual = null
const pendientes = []

Cypress.on('window:load', (ventana) => {
  ventanaActual = ventana
})

// Se copian los contadores antes de que la página se descargue; aquí no se pueden usar comandos de
// Cypress, así que se envían en el afterEach
Cypress.on('window:before:unload', () => {
  if (ventanaActual?.__coverage__) {
    pendientes.push(JSON.parse(JSON.stringify(ventanaActual.__coverage__)))
  }
  ventanaActual = null
})

afterEach(() => {
  if (ventanaActual?.__coverage__) pendientes.push(ventanaActual.__coverage__)
  ventanaActual = null
  // splice vacía la lista: la página siguiente empieza sin contadores pendientes
  for (const cobertura of pendientes.splice(0)) {
    cy.task('guardarCobertura', cobertura, { log: false })
  }
})
