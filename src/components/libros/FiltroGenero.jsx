import { useId } from 'react'

// Cada opción es un radio nativo dentro de su label, con aspecto de botón segmentado.
// La elegida se marca con fondo primario y el foco de teclado se ve en el label
const clasesOpcion =
  'cursor-pointer rounded-lg border border-primario bg-superficie px-4 py-1.5 font-semibold text-primario hover:bg-fondo has-checked:bg-primario has-checked:text-sobre-primario has-focus-visible:outline-3 has-focus-visible:outline-offset-2 has-focus-visible:outline-primario'

// Filtro de libros por género, con la cantidad de libros de cada uno. Grupo de radios: una sola
// parada de Tab y flechas para cambiar de opción. El género elegido vive en la URL (lo maneja la
// página); con un género desconocido ninguna opción queda marcada
function FiltroGenero({ generos, generoId, onCambiar }) {
  const nombreGrupo = useId()

  return (
    <fieldset className="mb-2">
      <legend className="mb-2 text-sm font-semibold text-texto">Género literario</legend>
      {/* En fila en pantallas angostas; en columna junto a los libros en pantallas grandes */}
      <div className="flex flex-wrap gap-2 lg:flex-col">
        {generos.map((genero) => (
          <label key={genero.id} className={clasesOpcion}>
            <input
              type="radio"
              name={nombreGrupo}
              value={genero.id}
              checked={generoId === genero.id}
              onChange={() => onCambiar(genero.id)}
              className="sr-only"
            />
            {genero.nombre} ({genero.totalLibros})
          </label>
        ))}
      </div>
    </fieldset>
  )
}

export default FiltroGenero
