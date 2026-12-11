import { act, screen } from '@testing-library/react'
import { arrancar } from './arranque.js'
import { NOMBRE_SITIO } from './config/sitio.js'
import { ESTADOS_MOCK } from './utils/mock.js'

// Arranque con dependencias de prueba: navegador con o sin Service Workers y un import del mock
// que entrega su función de inicio o falla. En Jest la API simulada la atiende el servidor MSW del
// setup, así que iniciarMock no necesita hacer nada

const CON_SERVICE_WORKER = { serviceWorker: { register() {} } }
const DESCARGA_FALLIDA = new TypeError('Failed to fetch dynamically imported module: /assets/browser.js')

let contenedor
let raiz
let consoleError

beforeEach(() => {
  contenedor = document.createElement('div')
  document.body.append(contenedor)
  consoleError = jest.spyOn(console, 'error').mockImplementation(() => {})
})

afterEach(() => {
  act(() => raiz?.unmount())
  raiz = undefined
  contenedor.remove()
  jest.restoreAllMocks()
})

async function arrancarCon(opciones) {
  let resultado
  await act(async () => {
    resultado = await arrancar({ contenedor, ...opciones })
  })
  raiz = resultado.raiz
  return resultado.estado
}

describe('arrancar', () => {
  it('con la API simulada iniciada monta la aplicación en la ruta actual', async () => {
    const iniciarMock = jest.fn().mockResolvedValue(undefined)

    const estado = await arrancarCon({ navegador: CON_SERVICE_WORKER, importar: async () => ({ iniciarMock }) })

    expect(estado).toBe(ESTADOS_MOCK.activo)
    expect(iniciarMock).toHaveBeenCalledTimes(1)
    expect(
      await screen.findByRole('heading', { level: 1, name: `Te damos la bienvenida a ${NOMBRE_SITIO}` }),
    ).toBeInTheDocument()
    expect(consoleError).not.toHaveBeenCalled()
  })

  it('sin Service Workers no intenta iniciar el mock y muestra el aviso', async () => {
    const importar = jest.fn()

    const estado = await arrancarCon({ navegador: {}, importar })

    expect(estado).toBe(ESTADOS_MOCK.sinServiceWorker)
    expect(importar).not.toHaveBeenCalled()
    expect(screen.getByRole('alert')).toHaveTextContent('Este navegador no permite Service Workers')
  })

  it('si el mock no se descarga muestra el aviso de carga y registra el error', async () => {
    const estado = await arrancarCon({
      navegador: CON_SERVICE_WORKER,
      importar: async () => {
        throw DESCARGA_FALLIDA
      },
    })

    expect(estado).toBe(ESTADOS_MOCK.errorCarga)
    expect(screen.getByRole('alert')).toHaveTextContent('No se pudieron descargar los datos simulados')
    expect(consoleError).toHaveBeenCalledWith('No se pudo cargar la API simulada:', DESCARGA_FALLIDA)
  })

  it('si el mock no puede iniciar muestra el aviso de inicio y registra el error', async () => {
    const rechazo = new DOMException('Failed to register a ServiceWorker', 'SecurityError')

    const estado = await arrancarCon({
      navegador: CON_SERVICE_WORKER,
      importar: async () => ({ iniciarMock: () => Promise.reject(rechazo) }),
    })

    expect(estado).toBe(ESTADOS_MOCK.errorInicio)
    expect(screen.getByRole('alert')).toHaveTextContent('El navegador no permitió iniciar los datos simulados')
    expect(consoleError).toHaveBeenCalledWith('No se pudo iniciar la API simulada:', rechazo)
  })
})
