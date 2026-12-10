// Parte de Node de la cobertura E2E (la usa setupNodeEvents en cypress.config.js).
// La tarea guardarCobertura recibe los contadores que el build instrumentado deja en
// window.__coverage__ y los suma a los de las pruebas anteriores en .nyc_output/out.json.
// Con ese archivo, nyc genera el reporte al terminar (scripts/e2e.js)
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import libCoverage from 'istanbul-lib-coverage'

export function registrarCobertura(on, config) {
  const carpeta = join(config.projectRoot, '.nyc_output')
  const archivo = join(carpeta, 'out.json')

  on('task', {
    guardarCobertura(cobertura) {
      const anterior = existsSync(archivo) ? JSON.parse(readFileSync(archivo, 'utf8')) : {}
      const mapa = libCoverage.createCoverageMap(anterior)
      mapa.merge(cobertura)
      mkdirSync(carpeta, { recursive: true })
      writeFileSync(archivo, JSON.stringify(mapa))
      // Una tarea de Cypress debe devolver un valor distinto de undefined
      return null
    },
  })
}
