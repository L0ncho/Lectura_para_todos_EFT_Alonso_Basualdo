// Fechas de calendario como texto AAAA-MM-DD, en la hora local del navegador. Al ser texto con
// ceros a la izquierda, dos fechas se comparan directamente (orden alfabético = orden cronológico)

function dosDigitos(numero) {
  return String(numero).padStart(2, '0')
}

// Fecha local de un Date o de un instante en milisegundos
export function fechaIso(momento) {
  const fecha = new Date(momento)
  return `${fecha.getFullYear()}-${dosDigitos(fecha.getMonth() + 1)}-${dosDigitos(fecha.getDate())}`
}

// Fecha AAAA-MM-DD desplazada en días (negativo hacia el pasado). Se trabaja a mediodía para que
// un cambio de horario de verano no mueva el resultado al día anterior o siguiente
export function sumarDias(fecha, dias) {
  const [anio, mes, dia] = fecha.split('-').map(Number)
  return fechaIso(new Date(anio, mes - 1, dia + dias, 12))
}
