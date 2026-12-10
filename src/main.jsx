import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { BrowserRouter } from 'react-router'
import './index.css'
import App from './App.jsx'
import { BASE_URL } from './config/entorno.js'
import { iniciarMock } from './mocks/browser.js'

// Se renderiza después de iniciar la API simulada para que ninguna petición se adelante al worker
await iniciarMock()

createRoot(document.getElementById('root')).render(
  <StrictMode>
    <BrowserRouter basename={BASE_URL}>
      <App />
    </BrowserRouter>
  </StrictMode>,
)
