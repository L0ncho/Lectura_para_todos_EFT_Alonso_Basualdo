import { Link } from 'react-router'
import SinCopias from '../libros/SinCopias.jsx'
import { formatearIsbn } from '../../utils/isbn.js'

// Ficha del libro (autor, año de publicación, ISBN y género) y sus copias
function DatosLibro({ libro }) {
  const copias = [
    { termino: 'Copias en total', valor: libro.copiasTotales },
    { termino: 'Prestadas', valor: libro.copiasPrestadas },
    { termino: 'Disponibles', valor: libro.copiasDisponibles },
  ]

  return (
    <div className="rounded-xl border border-borde bg-superficie p-5 lg:sticky lg:top-4">
      <dl className="mb-4 grid grid-cols-[auto_1fr] gap-x-6 gap-y-2 text-sm">
        <dt className="font-semibold text-texto-suave">Autor</dt>
        <dd className="text-texto">{libro.autor}</dd>
        <dt className="font-semibold text-texto-suave">Año de publicación</dt>
        <dd className="text-texto">{libro.anioPublicacion}</dd>
        <dt className="font-semibold text-texto-suave">ISBN</dt>
        <dd className="font-mono text-texto">{formatearIsbn(libro.isbn)}</dd>
        <dt className="font-semibold text-texto-suave">Género</dt>
        <dd>
          <Link to={`/libros?genero=${encodeURIComponent(libro.genero.id)}`}>{libro.genero.nombre}</Link>
        </dd>
      </dl>
      <dl className="grid grid-cols-3 gap-2 text-sm">
        {copias.map(({ termino, valor }) => (
          <div key={termino} className="rounded-lg bg-fondo px-3 py-2">
            <dt className="text-texto-suave">{termino}</dt>
            <dd className="text-lg font-bold text-texto">{valor}</dd>
          </div>
        ))}
      </dl>
      {libro.copiasDisponibles === 0 && (
        <div className="mt-3">
          <SinCopias />
        </div>
      )}
    </div>
  )
}

export default DatosLibro
