import { clasesEtiqueta } from '../../styles/clases.js'
import { ESTADOS_PRESTAMO, estadoPrestamo } from '../../utils/prestamos.js'

const PRESENTACION = {
  [ESTADOS_PRESTAMO.vigente]: { texto: 'Vigente', clases: 'border-exito text-exito' },
  [ESTADOS_PRESTAMO.vencido]: { texto: 'Vencido', clases: 'border-peligro text-peligro' },
}

// Estado de un préstamo según su fecha de devolución y la fecha de hoy (AAAA-MM-DD). Se distingue
// por el texto, no solo por el color
function EstadoPrestamo({ fechaDevolucion, hoy }) {
  const { texto, clases } = PRESENTACION[estadoPrestamo(fechaDevolucion, hoy)]
  return <span className={`${clasesEtiqueta} ${clases}`}>{texto}</span>
}

export default EstadoPrestamo
