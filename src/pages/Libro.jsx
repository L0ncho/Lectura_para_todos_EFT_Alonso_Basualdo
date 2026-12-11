import { useParams } from 'react-router'
import Boton from '../components/Boton.jsx'
import EstadoConsulta from '../components/EstadoConsulta.jsx'
import ProveedorApollo from '../components/ProveedorApollo.jsx'
import TituloPagina from '../components/TituloPagina.jsx'
import DatosLibro from '../components/libro/DatosLibro.jsx'
import TablaPrestamos from '../components/libro/TablaPrestamos.jsx'
import { useDetalleLibro } from '../hooks/useDetalleLibro.js'
import { useVolver } from '../hooks/useVolver.js'
import { ahora } from '../services/reloj.js'
import { TIPOS_ERROR } from '../utils/errores.js'
import { fechaIso } from '../utils/fechas.js'

const SALIDA = { to: '/libros', texto: 'Ver los libros por género' }

// Datos y préstamos de un libro (GraphQL). Un id inválido o inexistente se informa como "no
// encontrado" (lo resuelve useDetalleLibro)
function ContenidoLibro({ id }) {
  const { datos: libro, cargando, error, reintentar } = useDetalleLibro(id)
  const hoy = fechaIso(ahora())

  const noEncontrado = error?.tipo === TIPOS_ERROR.noEncontrado
  const titulo = libro?.titulo ?? (noEncontrado ? 'Libro no encontrado' : 'Libro')

  return (
    <>
      <TituloPagina texto={titulo} />
      <h1>{titulo}</h1>
      <EstadoConsulta
        cargando={cargando}
        error={error}
        reintentar={reintentar}
        salida={SALIDA}
        textoCargando="Cargando préstamos del libro…"
      >
        {libro && (
          <>
            <DatosLibro libro={libro} />
            <TablaPrestamos prestamos={libro.prestamos} hoy={hoy} />
          </>
        )}
      </EstadoConsulta>
    </>
  )
}

function Libro() {
  const { id } = useParams()
  const volver = useVolver('/libros')

  return (
    <section>
      <Boton variante="secundario" tamano="compacto" onClick={volver} className="mb-4">
        <span aria-hidden="true">←</span> Volver
      </Boton>
      <ProveedorApollo>
        {/* key: al cambiar de libro el contenido parte de cero */}
        <ContenidoLibro key={id} id={id} />
      </ProveedorApollo>
    </section>
  )
}

export default Libro
