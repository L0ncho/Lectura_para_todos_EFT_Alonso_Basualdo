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
//   reemplazados, handlers y listeners del servidor agregados, almacenamiento (modo de simulación
//   y tema) y caché del cliente Apollo de la aplicación.
// Los archivos con @jest-environment node (sin window) usan solo la parte que no depende del DOM

const hayDom = typeof window !== 'undefined'

// APIs del navegador que jsdom no implementa y que usa la aplicación
if (hayDom) {
  // BotonTema lee la preferencia de color del sistema; sin preferencia oscura
  window.matchMedia = (consulta) => ({
    matches: false,
    media: consulta,
    onchange: null,
    addEventListener() {},
    removeEventListener() {},
    addListener() {},
    removeListener() {},
    dispatchEvent: () => false,
  })
  // VolverArriba sube al inicio al navegar; jsdom no hace scroll y avisa "Not implemented"
  window.scrollTo = () => {}
}

configurarDemoras({ minima: 0, maxima: 0 })

beforeAll(() => server.listen({ onUnhandledRequest: 'error' }))

afterEach(async () => {
  // Primero los globales: una prueba pudo reemplazar localStorage o sessionStorage
  restaurarGlobales()
  server.resetHandlers()
  server.events.removeAllListeners()
  if (hayDom) {
    localStorage.clear()
    sessionStorage.clear()
  }
  await reiniciarClienteApollo()
})

afterAll(() => server.close())
