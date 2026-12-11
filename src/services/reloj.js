// Único lugar de la aplicación que lee la hora actual (en milisegundos). Lo usan la API simulada,
// para calcular las fechas de los préstamos a partir del día de hoy, y las páginas, para el estado
// de cada préstamo (vigente o vencido) y el año del pie. Las pruebas lo controlan con
// temporizadores falsos que solo simulan Date (src/test/temporizadores.js) y jest.setSystemTime
export function ahora() {
  return Date.now()
}
