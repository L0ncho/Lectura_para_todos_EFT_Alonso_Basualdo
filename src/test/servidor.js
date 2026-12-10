import { setupServer } from 'msw/node'
import { handlers } from '../mocks/handlers.js'

// Servidor de pruebas único, con los mismos handlers que usa el sitio. Lo inicia y lo cierra
// src/test/configuracion.js. Cada prueba agrega sus casos especiales con server.use (por ejemplo,
// para simular un error); resetHandlers, que corre después de cada prueba, vuelve a los del sitio
export const server = setupServer(...handlers)
