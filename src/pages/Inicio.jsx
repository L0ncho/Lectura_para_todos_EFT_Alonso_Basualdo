import { Link } from 'react-router'
import TituloPagina from '../components/TituloPagina.jsx'
import { LIMITE_LIBROS_POR_GENERO } from '../config/api.js'
import { ESLOGAN, NOMBRE_SITIO } from '../config/sitio.js'
import { clasesBoton, clasesEnlaceBoton } from '../styles/clases.js'

function Inicio() {
  return (
    <section className="rounded-2xl border border-borde bg-superficie px-6 py-8 md:px-10 md:py-12">
      <TituloPagina />
      <h1>Te damos la bienvenida a {NOMBRE_SITIO}</h1>
      <p className="mb-2 font-titulos text-lg font-semibold text-texto">{ESLOGAN}</p>
      <p className="mb-6 max-w-[60ch] text-texto-suave">
        Explora los libros de la biblioteca por género literario (hasta {LIMITE_LIBROS_POR_GENERO} por
        género) con sus copias prestadas y disponibles, y revisa qué libros tiene en préstamo cada
        usuario, con sus fechas de préstamo y de devolución.
      </p>
      <div className="flex flex-wrap gap-3">
        <Link to="/libros" className={clasesEnlaceBoton}>
          Ver libros por género
        </Link>
        <Link to="/usuarios" className={clasesBoton('secundario')}>
          Ver usuarios y préstamos
        </Link>
      </div>
    </section>
  )
}

export default Inicio
