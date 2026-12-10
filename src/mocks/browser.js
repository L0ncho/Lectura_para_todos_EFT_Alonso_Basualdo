import { setupWorker } from 'msw/browser'
import { handlers } from './handlers.js'
import { BASE_URL, ES_DESARROLLO } from '../config/entorno.js'

export const worker = setupWorker(...handlers)

// El mock queda activo también en producción (GitHub Pages). El worker y su alcance usan la base
// del sitio. Las peticiones que no son de la API (scripts, estilos, imágenes) siguen a la red sin aviso
export function iniciarMock() {
  return worker.start({
    serviceWorker: {
      url: `${BASE_URL}mockServiceWorker.js`,
      options: { scope: BASE_URL },
    },
    onUnhandledRequest: 'bypass',
    quiet: !ES_DESARROLLO,
  })
}
