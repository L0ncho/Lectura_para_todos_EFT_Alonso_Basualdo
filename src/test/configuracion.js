import '@testing-library/jest-dom'
import { server } from './servidor.js'

// Setup común de Jest (setupFilesAfterEnv): corre en cada archivo de pruebas, antes de sus pruebas.
// API simulada con el servidor MSW y los handlers del sitio. Una petición sin handler es un error
// de la prueba (onUnhandledRequest: 'error'), no una advertencia que se pierde

beforeAll(() => server.listen({ onUnhandledRequest: 'error' }))

afterEach(() => server.resetHandlers())

afterAll(() => server.close())
