import { sumarDias } from './fechas.js'

// Reglas de los préstamos, compartidas por la API simulada, la interfaz y las pruebas E2E.
// Todos los préstamos de la biblioteca son actuales (libros que el usuario todavía tiene).
// hoy es una fecha AAAA-MM-DD (utils/fechas.js)

export const ESTADOS_PRESTAMO = {
  vigente: 'vigente',
  vencido: 'vencido',
}

export function prestamosDelLibro(prestamos, libroId) {
  return prestamos.filter((prestamo) => prestamo.libroId === libroId)
}

export function prestamosDelUsuario(prestamos, usuarioId) {
  return prestamos.filter((prestamo) => prestamo.usuarioId === usuarioId)
}

// Copias de un libro: las disponibles son las totales menos las prestadas
export function copiasDelLibro(libro, prestamos) {
  const prestadas = prestamosDelLibro(prestamos, libro.id).length
  return {
    copiasTotales: libro.copias,
    copiasPrestadas: prestadas,
    copiasDisponibles: libro.copias - prestadas,
  }
}

// Los datos guardan hace cuántos días se prestó el libro y el plazo en días: así las fechas se
// calculan desde hoy y siempre hay préstamos vigentes y vencidos, sin importar cuándo se abra el sitio
export function fechasDelPrestamo(prestamo, hoy) {
  const fechaPrestamo = sumarDias(hoy, -prestamo.prestadoHaceDias)
  return {
    fechaPrestamo,
    fechaDevolucion: sumarDias(fechaPrestamo, prestamo.plazoDias),
  }
}

// Vencido si la fecha de devolución ya pasó; el mismo día de la devolución sigue vigente
export function estadoPrestamo(fechaDevolucion, hoy) {
  return fechaDevolucion < hoy ? ESTADOS_PRESTAMO.vencido : ESTADOS_PRESTAMO.vigente
}

// Orden alfabético en español (tildes y ñ incluidas), sin modificar el arreglo original
export function ordenarPor(lista, campo) {
  return [...lista].sort((a, b) => a[campo].localeCompare(b[campo], 'es'))
}
