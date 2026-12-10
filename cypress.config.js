import { defineConfig } from 'cypress'
import { registrarCobertura } from './cypress/cobertura.js'

// Pruebas end-to-end contra el build instrumentado servido con vite preview (scripts/e2e.js), con la
// API simulada (MSW) funcionando en el navegador como en GitHub Pages.
// baseUrl es la base de vite.config.js servida en 127.0.0.1:4173; scripts/e2e.js toma de aquí el
// host y el puerto en que levanta el servidor antes de abrir Cypress. Se usa 127.0.0.1 y no localhost
// porque localhost puede resolverse a IPv6 (::1) o a IPv4 según el equipo, y el servidor, la
// espera y Cypress deben apuntar a la misma dirección
export default defineConfig({
  // El proyecto no usa Cypress.env() desde el navegador: se desactiva el acceso y así desaparece
  // la advertencia que Cypress muestra en cada ejecución
  allowCypressEnv: false,
  e2e: {
    baseUrl: 'http://127.0.0.1:4173/Lectura_para_todos_EFT_Alonso_Basualdo/',
    specPattern: 'cypress/e2e/**/*.cy.js',
    supportFile: 'cypress/support/e2e.js',
    // Tarea que guarda la cobertura E2E de cada prueba (cypress/support/cobertura.js la envía)
    setupNodeEvents(on, config) {
      registrarCobertura(on, config)
    },
  },
})
