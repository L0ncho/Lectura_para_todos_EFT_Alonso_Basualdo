import { useEffect, useState } from 'react'
import { obtenerJson } from '../services/clienteHttp.js'
import { derivarEstadoConsulta } from '../utils/consulta.js'
import { TIPOS_ERROR } from '../utils/errores.js'

// Consulta a la API REST. recurso: { ruta, validar } (ver services/biblioteca.js); con recurso
// null no se hace ninguna petición. Devuelve { datos, cargando, error, reintentar }:
// - al cambiar de ruta o reintentar, se vuelve a cargar (sin mostrar los datos anteriores);
// - al salir de la página o cambiar de ruta, la petición en curso se cancela y su resultado se
//   descarta, aunque haya llegado: una cancelación nunca se muestra como error.
// El efecto depende de la ruta y del validador, no del objeto recurso: un recurso creado de nuevo
// en cada render no repite la petición
const SIN_RESULTADO = { clave: null, datos: undefined, error: null }

export function useConsulta(recurso) {
  const ruta = recurso?.ruta ?? null
  const validar = recurso?.validar
  const [numeroIntento, setNumeroIntento] = useState(0)
  // Última consulta terminada: su clave (ruta e intento), sus datos y su error
  const [resultado, setResultado] = useState(SIN_RESULTADO)
  const [rutaActual, setRutaActual] = useState(ruta)
  const clave = `${ruta}#${numeroIntento}`

  // Al cambiar de ruta se olvida el resultado anterior (ajuste de estado durante el render, sin
  // efecto). Así, al volver a una ruta ya consultada, se muestra la carga y no su resultado viejo
  if (rutaActual !== ruta) {
    setRutaActual(ruta)
    setResultado(SIN_RESULTADO)
  }

  useEffect(() => {
    if (ruta === null) return

    const controlador = new AbortController()
    const claveConsulta = `${ruta}#${numeroIntento}`

    obtenerJson(ruta, { signal: controlador.signal, validar })
      .then((datos) => {
        if (!controlador.signal.aborted) setResultado({ clave: claveConsulta, datos, error: null })
      })
      .catch((error) => {
        if (controlador.signal.aborted || error.tipo === TIPOS_ERROR.cancelado) return
        setResultado({ clave: claveConsulta, datos: undefined, error })
      })

    return () => controlador.abort()
  }, [ruta, validar, numeroIntento])

  function reintentar() {
    if (ruta !== null) setNumeroIntento((numero) => numero + 1)
  }

  const estado = derivarEstadoConsulta({
    hayRuta: ruta !== null,
    terminada: resultado.clave === clave,
    resultado,
  })
  return { ...estado, reintentar }
}
