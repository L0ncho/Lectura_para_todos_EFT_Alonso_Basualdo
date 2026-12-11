import { useSearchParams } from 'react-router'
import EstadoConsulta from '../components/EstadoConsulta.jsx'
import TituloPagina from '../components/TituloPagina.jsx'
import FiltroGenero from '../components/libros/FiltroGenero.jsx'
import TarjetaLibro from '../components/libros/TarjetaLibro.jsx'
import { LIMITE_LIBROS_POR_GENERO } from '../config/api.js'
import { useGeneros } from '../hooks/useGeneros.js'
import { useLibrosDelGenero } from '../hooks/useLibrosDelGenero.js'
import { textoCantidadLibros } from '../utils/biblioteca.js'

const PARAMETRO_GENERO = 'genero'
const SALIDA_GENEROS = { to: '/', texto: 'Volver al inicio' }
const SALIDA_LIBROS = { to: '/libros', texto: 'Ver los géneros disponibles' }

function Libros() {
  const generos = useGeneros()
  // El género vive en la URL (?genero=fantasia): se puede compartir y sobrevive a la recarga. Sin
  // género en la URL se muestra el primero de la lista. Los libros se piden en cuanto se conoce el
  // género, sin esperar la lista de géneros cuando viene en la URL
  const [parametros, setParametros] = useSearchParams()
  const generoId = parametros.get(PARAMETRO_GENERO) || (generos.datos?.[0]?.id ?? null)
  const libros = useLibrosDelGenero(generoId)

  // replace: cambiar de género no agrega entradas al historial ("Volver" no recorre géneros)
  function cambiarGenero(nuevoGenero) {
    setParametros({ [PARAMETRO_GENERO]: nuevoGenero }, { replace: true })
  }

  // En pantallas grandes, los géneros a la izquierda (quedan a la vista al bajar) y los libros a la
  // derecha; en pantallas angostas, uno debajo del otro
  return (
    <section>
      <TituloPagina texto="Libros por género" />
      <h1>Libros por género</h1>
      <p className="mb-6 max-w-[60ch] text-texto-suave">
        Elige un género literario para ver sus libros, cuántas copias están prestadas y disponibles,
        y quiénes los tienen. Se muestran hasta {LIMITE_LIBROS_POR_GENERO} libros por género.
      </p>

      <div className="grid gap-6 lg:grid-cols-[15rem_minmax(0,1fr)] lg:items-start lg:gap-8">
        {/* Si no llegan los géneros, su aviso de error ocupa todo el ancho y no la columna angosta */}
        <div className={generos.error ? 'lg:col-span-2' : 'lg:sticky lg:top-4'}>
          <EstadoConsulta
            cargando={generos.cargando}
            error={generos.error}
            reintentar={generos.reintentar}
            salida={SALIDA_GENEROS}
            textoCargando="Cargando géneros…"
            vacio={
              generos.datos?.length === 0 && {
                titulo: 'Sin géneros disponibles',
                texto: 'Por ahora la biblioteca no tiene géneros para mostrar.',
              }
            }
          >
            {generos.datos?.length > 0 && (
              <FiltroGenero generos={generos.datos} generoId={generoId} onCambiar={cambiarGenero} />
            )}
          </EstadoConsulta>
        </div>

        <div>
          {generoId !== null && (
            <EstadoConsulta
              cargando={libros.cargando}
              error={libros.error}
              reintentar={libros.reintentar}
              salida={SALIDA_LIBROS}
              textoCargando="Cargando libros…"
              vacio={
                libros.datos?.libros.length === 0 && {
                  titulo: 'Sin libros en este género',
                  texto: 'Por ahora no hay libros de este género en la biblioteca.',
                }
              }
            >
              {libros.datos && <h2>{libros.datos.genero.nombre}</h2>}
              {/* Región siempre montada: al cambiar de género solo cambia su texto, y así los
                  lectores de pantalla anuncian la nueva cantidad */}
              <p aria-live="polite" className="mb-4 text-sm text-texto-suave">
                {libros.datos && textoCantidadLibros(libros.datos.libros.length, libros.datos.total)}
              </p>
              {libros.datos?.libros.length > 0 && (
                <ul className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
                  {libros.datos.libros.map((libro) => (
                    <li key={libro.id}>
                      <TarjetaLibro libro={libro} />
                    </li>
                  ))}
                </ul>
              )}
            </EstadoConsulta>
          )}
        </div>
      </div>
    </section>
  )
}

export default Libros
