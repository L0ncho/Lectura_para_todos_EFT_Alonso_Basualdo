import EstadoPrestamo from '../prestamos/EstadoPrestamo.jsx'
import {
  clasesCelda,
  clasesCeldaEncabezado,
  clasesContenedorTabla,
  clasesTabla,
} from '../../styles/clases.js'
import { formatearFecha } from '../../utils/formato.js'

// Préstamos actuales de un libro: quién lo tiene, desde cuándo, hasta cuándo y si está vencido.
// hoy: fecha AAAA-MM-DD con que se calcula el estado
function TablaPrestamos({ prestamos, hoy }) {
  return (
    <>
      <h2>Préstamos actuales</h2>
      {prestamos.length === 0 ? (
        <p className="text-texto-suave">Nadie tiene este libro en préstamo ahora.</p>
      ) : (
        <div className={clasesContenedorTabla}>
          <table className={clasesTabla}>
            <caption className="sr-only">Préstamos actuales del libro</caption>
            <thead>
              <tr>
                <th scope="col" className={clasesCeldaEncabezado}>Usuario</th>
                <th scope="col" className={clasesCeldaEncabezado}>Fecha de préstamo</th>
                <th scope="col" className={clasesCeldaEncabezado}>Fecha de devolución</th>
                <th scope="col" className={clasesCeldaEncabezado}>Estado</th>
              </tr>
            </thead>
            <tbody>
              {prestamos.map((prestamo) => (
                <tr key={prestamo.id}>
                  <th scope="row" className={`${clasesCelda} font-semibold`}>
                    {prestamo.usuario.nombre}
                  </th>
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
    </>
  )
}

export default TablaPrestamos
