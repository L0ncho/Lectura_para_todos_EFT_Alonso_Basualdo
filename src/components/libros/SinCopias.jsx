import { clasesEtiqueta } from '../../styles/clases.js'

// Aviso de que todas las copias del libro están prestadas
function SinCopias() {
  return <p className={`${clasesEtiqueta} border-acento text-acento`}>Sin copias disponibles</p>
}

export default SinCopias
