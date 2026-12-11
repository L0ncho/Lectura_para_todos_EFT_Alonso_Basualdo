// El formateador se crea una sola vez: construir un Intl en cada llamada es costoso.
// Las fechas sin hora ("2026-12-15") se interpretan en UTC; se formatean también en UTC para que
// la zona horaria del navegador no las corra un día
const formatoFecha = new Intl.DateTimeFormat('es-CL', {
  weekday: 'short',
  day: 'numeric',
  month: 'short',
  year: 'numeric',
  timeZone: 'UTC',
})

// Fecha AAAA-MM-DD: "2026-12-15" → "mar, 15 dic 2026"
export function formatearFecha(fechaIso) {
  return formatoFecha.format(new Date(fechaIso))
}

// Cantidad con su sustantivo en singular o plural: (1, 'copia', 'copias') → "1 copia"
export function formatearCantidad(cantidad, singular, plural) {
  return `${cantidad} ${cantidad === 1 ? singular : plural}`
}
