import '@testing-library/jest-dom'
import { restaurarGlobales } from './globales.js'
import { server } from './servidor.js'
import { configurarDemoras } from '../mocks/red.js'

// Setup común de Jest (setupFilesAfterEnv): corre en cada archivo de pruebas, antes de sus pruebas.
// - API simulada: el servidor MSW con los handlers del sitio. Una petición sin handler es un
//   error de la prueba (onUnhandledRequest: 'error'), no una advertencia que se pierde.
// - Demoras del mock mínimas: las pruebas no esperan la demora realista del navegador. La respuesta
//   lenta conserva sus 4 s; las pruebas que la usan avanzan el tiempo con temporizadores falsos.
// - Después de cada prueba se limpia el estado global para que ninguna dependa de otra: globales
//   reemplazados, handlers y listeners del servidor agregados y almacenamiento (modo de simulación).

configurarDemoras({ minima: 0, maxima: 0 })

beforeAll(() => server.listen({ onUnhandledRequest: 'error' }))

afterEach(() => {
  // Primero los globales: una prueba pudo reemplazar localStorage o sessionStorage
  restaurarGlobales()
  server.resetHandlers()
  server.events.removeAllListeners()
  localStorage.clear()
  sessionStorage.clear()
})

afterAll(() => server.close())
