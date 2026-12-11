import '@testing-library/jest-dom'
import { restaurarGlobales } from './globales.js'
import { server } from './servidor.js'
import { configurarDemoras } from '../mocks/red.js'
import { reiniciarClienteApollo } from '../services/clienteApollo.js'

// Setup común de Jest (setupFilesAfterEnv): corre en cada archivo de pruebas, antes de sus pruebas.
// - API simulada: el servidor MSW con los handlers del sitio. Una petición sin handler es un
//   error de la prueba (onUnhandledRequest: 'error'), no una advertencia que se pierde.
// - Demoras del mock mínimas: las pruebas no esperan la demora realista del navegador. La respuesta
//   lenta conserva sus 4 s; las pruebas que la usan avanzan el tiempo con temporizadores falsos.
// - Después de cada prueba se limpia el estado global para que ninguna dependa de otra: globales
//   reemplazados, handlers y listeners del servidor agregados, almacenamiento (modo de simulación)
//   y caché del cliente Apollo de la aplicación.

configurarDemoras({ minima: 0, maxima: 0 })

beforeAll(() => server.listen({ onUnhandledRequest: 'error' }))

afterEach(async () => {
  // Primero los globales: una prueba pudo reemplazar localStorage o sessionStorage
  restaurarGlobales()
  server.resetHandlers()
  server.events.removeAllListeners()
  localStorage.clear()
  sessionStorage.clear()
  await reiniciarClienteApollo()
})

afterAll(() => server.close())
