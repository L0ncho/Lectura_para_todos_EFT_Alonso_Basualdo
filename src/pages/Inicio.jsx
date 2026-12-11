import { Link } from 'react-router'
import TituloPagina from '../components/TituloPagina.jsx'
import { LIMITE_LIBROS_POR_GENERO } from '../config/api.js'
import { ESLOGAN, NOMBRE_SITIO } from '../config/sitio.js'
import { clasesBoton } from '../styles/clases.js'

// Accesos a las dos consultas de la biblioteca
const ACCESOS = [
  {
    titulo: 'Libros por género',
    texto: `Filtra por género literario (hasta ${LIMITE_LIBROS_POR_GENERO} libros por género) y revisa las copias prestadas y disponibles de cada libro y quiénes lo tienen.`,
    ruta: '/libros',
    enlace: 'Ver libros por género',
    variante: 'primario',
  },
  {
    titulo: 'Usuarios y préstamos',
    texto: 'Revisa qué libros tiene en préstamo cada usuario, con su fecha de préstamo, su fecha de devolución y si está vencido.',
    ruta: '/usuarios',
    enlace: 'Ver usuarios y préstamos',
    variante: 'secundario',
  },
]

// En pantallas grandes, la bienvenida a la izquierda y los accesos a la derecha
function Inicio() {
  return (
    <section className="grid gap-6 lg:grid-cols-[minmax(0,1.1fr)_minmax(0,1fr)] lg:items-center lg:gap-10">
      <TituloPagina />
      <div className="py-4 lg:py-10">
        <h1>Te damos la bienvenida a {NOMBRE_SITIO}</h1>
        <p className="mb-2 font-titulos text-lg font-semibold text-texto">{ESLOGAN}</p>
        <p className="max-w-[60ch] text-texto-suave">
          Consulta los libros de la biblioteca y sus préstamos: qué copias quedan disponibles, quién
          tiene cada libro y hasta cuándo.
        </p>
      </div>
      <ul className="grid gap-4">
        {ACCESOS.map((acceso) => (
          <li key={acceso.ruta}>
            <article className="flex h-full flex-col gap-3 rounded-2xl border border-borde bg-superficie p-6">
              <h2 className="mb-0">{acceso.titulo}</h2>
              <p className="text-texto-suave">{acceso.texto}</p>
              <Link to={acceso.ruta} className={`${clasesBoton(acceso.variante)} self-start`}>
                {acceso.enlace}
              </Link>
            </article>
          </li>
        ))}
      </ul>
    </section>
  )
}

export default Inicio
