import EstadoConsulta from '../components/EstadoConsulta.jsx'
import ProveedorApollo from '../components/ProveedorApollo.jsx'
import TituloPagina from '../components/TituloPagina.jsx'
import TarjetaUsuario from '../components/usuarios/TarjetaUsuario.jsx'
import { useUsuarios } from '../hooks/useUsuarios.js'
import { ahora } from '../services/reloj.js'
import { resumenUsuarios } from '../utils/biblioteca.js'
import { fechaIso } from '../utils/fechas.js'
import { formatearCantidad } from '../utils/formato.js'

const SALIDA = { to: '/', texto: 'Volver al inicio' }

// Usuarios con sus préstamos (GraphQL): un resumen y, por cada usuario, sus libros con las fechas
function ContenidoUsuarios() {
  const { datos: usuarios, cargando, error, reintentar } = useUsuarios()
  const hoy = fechaIso(ahora())
  const resumen = usuarios ? resumenUsuarios(usuarios, hoy) : null

  return (
    <EstadoConsulta
      cargando={cargando}
      error={error}
      reintentar={reintentar}
      salida={SALIDA}
      textoCargando="Cargando usuarios y préstamos…"
      vacio={
        usuarios?.length === 0 && {
          titulo: 'Sin usuarios',
          texto: 'Por ahora la biblioteca no tiene usuarios registrados.',
        }
      }
    >
      {usuarios?.length > 0 && (
        <>
          <p className="mb-6 font-semibold text-texto">
            {formatearCantidad(resumen.usuarios, 'usuario', 'usuarios')} ·{' '}
            {formatearCantidad(resumen.prestamos, 'libro prestado', 'libros prestados')} ·{' '}
            {formatearCantidad(resumen.vencidos, 'vencido', 'vencidos')}
          </p>
          <ul className="grid gap-4">
            {usuarios.map((usuario) => (
              <li key={usuario.id}>
                <TarjetaUsuario usuario={usuario} hoy={hoy} />
              </li>
            ))}
          </ul>
        </>
      )}
    </EstadoConsulta>
  )
}

function Usuarios() {
  return (
    <section>
      <TituloPagina texto="Usuarios y préstamos" />
      <h1>Usuarios y préstamos</h1>
      <p className="mb-6 max-w-[60ch] text-texto-suave">
        Cada usuario de la biblioteca con los libros que tiene en préstamo, la fecha en que los
        pidió y la fecha en que debe devolverlos.
      </p>
      <ProveedorApollo>
        <ContenidoUsuarios />
      </ProveedorApollo>
    </section>
  )
}

export default Usuarios
