import { within } from '@testing-library/react'

// Valor (dd, rol "definition") del término (dt, rol "term") indicado dentro de un contenedor con
// una lista de definiciones. Empareja términos y definiciones por su posición, como en el <dl>
export function valorDelTermino(contenedor, termino) {
  const terminos = within(contenedor).getAllByRole('term')
  const indice = terminos.findIndex((elemento) => elemento.textContent === termino)
  if (indice === -1) throw new Error(`No hay un término «${termino}».`)
  return within(contenedor).getAllByRole('definition')[indice]
}
