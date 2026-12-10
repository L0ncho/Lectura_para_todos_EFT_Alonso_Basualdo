import { Link, Route, Routes } from 'react-router'
import Generos from './pages/Generos.jsx'
import Inicio from './pages/Inicio.jsx'

export default function App() {
  return (
    <>
      <header>
        <nav aria-label="Principal">
          <Link to="/">Inicio</Link> · <Link to="/generos">Géneros</Link>
        </nav>
      </header>
      <main>
        <Routes>
          <Route path="/" element={<Inicio />} />
          <Route path="/generos" element={<Generos />} />
        </Routes>
      </main>
    </>
  )
}
