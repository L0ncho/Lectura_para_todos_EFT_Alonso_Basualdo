import { StrictMode } from 'react'
import { BrowserRouter } from 'react-router'
import App from './App.jsx'
import MockNoDisponible from './components/MockNoDisponible.jsx'
import { BASE_URL } from './config/entorno.js'
import { ESTADOS_MOCK } from './utils/mock.js'

// Lo que se monta según cómo arrancó la API simulada (utils/mock.js): la aplicación con su
// enrutador, o el aviso que explica por qué no se pueden mostrar los datos
function Raiz({ estado }) {
  return (
    <StrictMode>
      {estado === ESTADOS_MOCK.activo ? (
        <BrowserRouter basename={BASE_URL}>
          <App />
        </BrowserRouter>
      ) : (
        <MockNoDisponible estado={estado} />
      )}
    </StrictMode>
  )
}

export default Raiz
