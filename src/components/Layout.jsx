import { Suspense } from 'react'
import { Link, NavLink, Outlet } from 'react-router'
import BotonTema from './BotonTema.jsx'
import Cargando from './Cargando.jsx'
import IconoLibro from './IconoLibro.jsx'
import SelectorSimulacion from './SelectorSimulacion.jsx'
import VolverArriba from './VolverArriba.jsx'
import { ESLOGAN, NOMBRE_SITIO } from '../config/sitio.js'
import { ahora } from '../services/reloj.js'
import { clasesContenedor } from '../styles/clases.js'

const enlaces = [
  { ruta: '/', texto: 'Inicio' },
  { ruta: '/libros', texto: 'Libros' },
  { ruta: '/usuarios', texto: 'Usuarios' },
]

const clasesEnlaceNavegacion =
  'block rounded-md px-3 py-1.5 text-sobre-primario no-underline hover:bg-primario-oscuro hover:underline focus-visible:outline-sobre-primario aria-[current=page]:bg-primario-oscuro aria-[current=page]:underline aria-[current=page]:decoration-2 aria-[current=page]:underline-offset-4'

function Layout() {
  const anioActual = new Date(ahora()).getFullYear()

  return (
    <div className="flex min-h-screen flex-col">
      <VolverArriba />
      <header className="bg-primario py-4 text-sobre-primario">
        <div className={`${clasesContenedor} flex flex-col gap-3 md:flex-row md:items-center md:justify-between`}>
          <div className="flex items-center gap-3">
            <IconoLibro className="size-10 shrink-0" />
            <div>
              <Link
                to="/"
                className="font-titulos text-2xl font-bold text-sobre-primario no-underline hover:underline focus-visible:outline-sobre-primario"
              >
                {NOMBRE_SITIO}
              </Link>
              <p className="mt-0.5 text-sm">{ESLOGAN}</p>
            </div>
          </div>
          <div className="flex flex-wrap items-center justify-between gap-2">
            <nav aria-label="Navegación principal">
              <ul className="flex gap-1">
                {enlaces.map((enlace) => (
                  <li key={enlace.ruta}>
                    <NavLink
                      to={enlace.ruta}
                      end={enlace.ruta === '/'}
                      className={clasesEnlaceNavegacion}
                    >
                      {enlace.texto}
                    </NavLink>
                  </li>
                ))}
              </ul>
            </nav>
            <BotonTema />
          </div>
        </div>
      </header>
      <main className={`${clasesContenedor} flex-1 py-6 md:py-8`}>
        {/* Solo el contenido espera la carga de la página; encabezado y pie siguen visibles */}
        <Suspense fallback={<Cargando texto="Cargando página…" />}>
          <Outlet />
        </Suspense>
      </main>
      <footer className="border-t border-borde bg-superficie py-4 text-sm text-texto-suave">
        <div
          className={`${clasesContenedor} flex flex-col items-center gap-3 text-center md:flex-row md:justify-between md:text-left`}
        >
          <p>© {anioActual} {NOMBRE_SITIO} · Datos simulados</p>
          <SelectorSimulacion />
        </div>
      </footer>
    </div>
  )
}

export default Layout
