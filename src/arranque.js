import { createElement } from 'react'
import { createRoot } from 'react-dom/client'
import Raiz from './Raiz.jsx'
import { estadoMock, soportaServiceWorker } from './utils/mock.js'

// Arranque de la aplicación en el navegador: inicia la API simulada y monta la aplicación, o el
// aviso que explica por qué no se puede mostrar. main.jsx solo llama a arrancar(); las pruebas
// lo llaman con sus propias dependencias

// El mock se importa de forma dinámica: MSW queda en un archivo propio que no cambia entre
// publicaciones y el navegador lo reutiliza desde su caché
function importarMock() {
  return import('./mocks/browser.js')
}

// Inicia la API simulada y devuelve los errores observados en cada etapa ({} si no hubo).
// Importarla también puede fallar sin problemas de red: MSW lee localStorage al cargarse y, con el
// almacenamiento bloqueado, el navegador lanza SecurityError. estadoMock distingue ambos casos
export async function iniciarApiSimulada(importar = importarMock) {
  let iniciarMock
  try {
    ;({ iniciarMock } = await importar())
  } catch (error) {
    console.error('No se pudo cargar la API simulada:', error)
    return { errorImportacion: error }
  }

  try {
    await iniciarMock()
    return {}
  } catch (error) {
    console.error('No se pudo iniciar la API simulada:', error)
    return { errorArranque: error }
  }
}

// Se renderiza después de iniciar la API simulada para que ninguna petición se adelante al
// worker. Si el navegador no ofrece Service Workers no se intenta: se muestra el aviso que lo
// explica en lugar de una aplicación donde todas las consultas fallarían como "sin conexión".
// Devuelve el estado con que arrancó y la raíz de React (las pruebas la desmontan)
export async function arrancar({
  contenedor = document.getElementById('root'),
  navegador = window.navigator,
  importar = importarMock,
} = {}) {
  const soportado = soportaServiceWorker(navegador)
  const errores = soportado ? await iniciarApiSimulada(importar) : {}
  const estado = estadoMock({ soportado, ...errores })
  const raiz = createRoot(contenedor)
  raiz.render(createElement(Raiz, { estado }))
  return { estado, raiz }
}
