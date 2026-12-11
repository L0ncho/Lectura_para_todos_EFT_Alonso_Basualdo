import { useId } from 'react'
import { Link } from 'react-router'
import EstadoPrestamo from '../prestamos/EstadoPrestamo.jsx'
import {
  clasesCelda,
  clasesCeldaEncabezado,
  clasesContenedorTabla,
  clasesTabla,
} from '../../styles/clases.js'
import { formatearCantidad, formatearFecha } from '../../utils/formato.js'
import { formatearIsbn } from '../../utils/isbn.js'

// Un usuario con los libros que tiene en préstamo: título (enlace al detalle), autor, ISBN,
// fechas y estado. hoy: fecha AAAA-MM-DD con que se calcula el estado
function TarjetaUsuario({ usuario, hoy }) {
  const { prestamos } = usuario
  const idNombre = useId()

  // El nombre da nombre a la tarjeta: los lectores de pantalla la anuncian por el usuario
  return (
    <article aria-labelledby={idNombre} className="rounded-xl border border-borde bg-superficie p-5">
      <header className="mb-3 flex flex-wrap items-baseline justify-between gap-2">
        <h2 id={idNombre} className="mb-0">
          {usuario.nombre}
        </h2>
        <p className="text-sm text-texto-suave">
          {prestamos.length > 0
            ? `${formatearCantidad(prestamos.length, 'libro', 'libros')} en préstamo`
            : 'Sin libros en préstamo'}
        </p>
      </header>

      {prestamos.length > 0 && (
        <div className={clasesContenedorTabla}>
          <table className={clasesTabla}>
            <caption className="sr-only">Libros en préstamo de {usuario.nombre}</caption>
            <thead>
              <tr>
                <th scope="col" className={clasesCeldaEncabezado}>Libro</th>
                <th scope="col" className={clasesCeldaEncabezado}>Autor</th>
                <th scope="col" className={clasesCeldaEncabezado}>ISBN</th>
                <th scope="col" className={clasesCeldaEncabezado}>Fecha de préstamo</th>
                <th scope="col" className={clasesCeldaEncabezado}>Fecha de devolución</th>
                <th scope="col" className={clasesCeldaEncabezado}>Estado</th>
              </tr>
            </thead>
            <tbody>
              {prestamos.map((prestamo) => (
                <tr key={prestamo.id}>
                  <th scope="row" className={clasesCelda}>
                    <Link to={`/libros/${prestamo.libro.id}`}>{prestamo.libro.titulo}</Link>
                  </th>
                  <td className={clasesCelda}>{prestamo.libro.autor}</td>
                  <td className={`${clasesCelda} font-mono whitespace-nowrap`}>{formatearIsbn(prestamo.libro.isbn)}</td>
                  <td className={clasesCelda}>{formatearFecha(prestamo.fechaPrestamo)}</td>
                  <td className={clasesCelda}>{formatearFecha(prestamo.fechaDevolucion)}</td>
                  <td className={clasesCelda}>
                    <EstadoPrestamo fechaDevolucion={prestamo.fechaDevolucion} hoy={hoy} />
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </article>
  )
}

export default TarjetaUsuario
