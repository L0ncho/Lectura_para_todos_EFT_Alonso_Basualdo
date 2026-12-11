import { useId } from 'react'
import { Link } from 'react-router'
import SinCopias from './SinCopias.jsx'
import { clasesBoton } from '../../styles/clases.js'
import { formatearIsbn } from '../../utils/isbn.js'

// Tarjeta de un libro del listado por género: título, autor, ISBN, copias prestadas y
// disponibles, quiénes lo tienen en préstamo y el enlace al detalle de sus préstamos
function TarjetaLibro({ libro }) {
  const idTitulo = useId()

  // El título da nombre a la tarjeta: los lectores de pantalla la anuncian por el libro
  return (
    <article
      aria-labelledby={idTitulo}
      className="flex h-full flex-col gap-3 rounded-xl border border-borde bg-superficie p-5"
    >
      <header>
        <h3 id={idTitulo}>{libro.titulo}</h3>
        <p className="text-texto-suave">{libro.autor}</p>
      </header>
      <p className="text-sm text-texto-suave">
        ISBN <span className="font-mono text-texto">{formatearIsbn(libro.isbn)}</span>
      </p>

      <dl className="grid grid-cols-2 gap-2 text-sm">
        <div className="rounded-lg bg-fondo px-3 py-2">
          <dt className="text-texto-suave">Prestadas</dt>
          <dd className="text-lg font-bold text-texto">{libro.copiasPrestadas}</dd>
        </div>
        <div className="rounded-lg bg-fondo px-3 py-2">
          <dt className="text-texto-suave">Disponibles</dt>
          <dd className="text-lg font-bold text-texto">
            {libro.copiasDisponibles}{' '}
            <span className="text-sm font-normal text-texto-suave">de {libro.copiasTotales}</span>
          </dd>
        </div>
      </dl>
      {libro.copiasDisponibles === 0 && <SinCopias />}

      <div className="text-sm">
        <p className="font-semibold text-texto">En préstamo a</p>
        {libro.usuariosConPrestamo.length > 0 ? (
          <ul className="list-disc pl-5 text-texto">
            {libro.usuariosConPrestamo.map((usuario) => (
              <li key={usuario.id}>{usuario.nombre}</li>
            ))}
          </ul>
        ) : (
          <p className="text-texto-suave">Nadie lo tiene prestado ahora.</p>
        )}
      </div>

      <Link to={`/libros/${libro.id}`} className={`${clasesBoton('secundario', 'compacto')} mt-auto self-start`}>
        Ver préstamos<span className="sr-only"> de {libro.titulo}</span>
      </Link>
    </article>
  )
}

export default TarjetaLibro
