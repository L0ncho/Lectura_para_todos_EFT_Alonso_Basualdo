// Validación del ISBN-13 (13 dígitos, sin guiones). El último dígito es el verificador: se
// multiplican los 12 primeros alternando por 1 y por 3, se suman, y el verificador es lo que falta
// para llegar a la siguiente decena (10 - suma % 10, y 0 si el resultado es 10)

export function digitoVerificadorIsbn13(primeros12) {
  const suma = [...primeros12].reduce(
    (total, digito, indice) => total + Number(digito) * (indice % 2 === 0 ? 1 : 3),
    0,
  )
  return (10 - (suma % 10)) % 10
}

// Un ISBN-13 válido tiene 13 dígitos, empieza con 978 o 979 y su verificador es correcto
export function esIsbn13Valido(isbn) {
  if (typeof isbn !== 'string' || !/^97[89]\d{10}$/.test(isbn)) return false
  return digitoVerificadorIsbn13(isbn.slice(0, 12)) === Number(isbn[12])
}

// Formato de lectura con guiones: 978-956-9990-01-4 (prefijo, país, editorial, título y verificador
// de los ISBN de la biblioteca)
export function formatearIsbn(isbn) {
  return `${isbn.slice(0, 3)}-${isbn.slice(3, 6)}-${isbn.slice(6, 10)}-${isbn.slice(10, 12)}-${isbn.slice(12)}`
}
