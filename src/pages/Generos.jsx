import { useEffect, useState } from 'react'
import { API } from '../mocks/handlers.js'

// Lista los géneros que entrega la API simulada
export default function Generos() {
  const [generos, setGeneros] = useState(null)
  const [error, setError] = useState(false)

  useEffect(() => {
    let vigente = true
    fetch(`${API}/generos`)
      .then((respuesta) => {
        if (!respuesta.ok) throw new Error(`Estado ${respuesta.status}`)
        return respuesta.json()
      })
      .then((datos) => {
        if (vigente) setGeneros(datos)
      })
      .catch(() => {
        if (vigente) setError(true)
      })
    return () => {
      vigente = false
    }
  }, [])

  return (
    <>
      <h1>Géneros</h1>
      {error ? (
        <p role="alert">No se pudieron cargar los géneros.</p>
      ) : generos === null ? (
        <p role="status">Cargando géneros…</p>
      ) : (
        <ul>
          {generos.map((genero) => (
            <li key={genero.id}>{genero.nombre}</li>
          ))}
        </ul>
      )}
    </>
  )
}
