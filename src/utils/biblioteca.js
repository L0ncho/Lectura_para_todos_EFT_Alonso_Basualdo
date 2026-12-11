import { formatearCantidad } from './formato.js'
import { ESTADOS_PRESTAMO, estadoPrestamo } from './prestamos.js'

// Textos y cifras que muestran las páginas a partir de las respuestas de la API

// Cantidad de libros del género que se muestran: "Mostrando 10 de 13 libros" cuando la API entrega
// menos que el total (por el límite de 10), o solo el total cuando se muestran todos
export function textoCantidadLibros(mostrados, total) {
  if (mostrados < total) return `Mostrando ${mostrados} de ${formatearCantidad(total, 'libro', 'libros')}`
  return formatearCantidad(total, 'libro', 'libros')
}

// Resumen de la página de usuarios: cuántos usuarios hay, cuántos libros tienen prestados y
// cuántos de esos préstamos están vencidos hoy (fecha AAAA-MM-DD)
export function resumenUsuarios(usuarios, hoy) {
  const prestamos = usuarios.flatMap((usuario) => usuario.prestamos)
  const vencidos = prestamos.filter(
    (prestamo) => estadoPrestamo(prestamo.fechaDevolucion, hoy) === ESTADOS_PRESTAMO.vencido,
  )
  return {
    usuarios: usuarios.length,
    prestamos: prestamos.length,
    vencidos: vencidos.length,
  }
}
