import { conTiempoLimite } from './tiempoLimite.js'
import { BASE_URL } from '../config/entorno.js'
import { crearErrorDatosIncompletos, normalizarError } from '../utils/errores.js'

// Cliente HTTP de la API REST. Cada consulta:
// - tiene tiempo límite (incluida la lectura del cuerpo): al vencer da "tiempo-agotado";
// - se puede cancelar con su signal: da "cancelado", que las páginas nunca muestran como error;
// - se valida antes de entregarse: un JSON ilegible o datos que no pasan el validador dan
//   "datos-incompletos".
// No hay caché: cada visita pide los datos al servidor. Todos los errores salen normalizados

// Relativa a la base del sitio, para que funcione también en GitHub Pages
const BASE_API = `${BASE_URL}api`

async function leerMensaje(respuesta) {
  try {
    const cuerpo = await respuesta.json()
    return typeof cuerpo?.mensaje === 'string' ? cuerpo.mensaje : undefined
  } catch {
    return undefined
  }
}

async function pedir(url, signal) {
  let respuesta
  try {
    respuesta = await fetch(url, { signal, headers: { Accept: 'application/json' } })
  } catch (error) {
    // Solo el rechazo de fetch se considera falla de red
    throw normalizarError(error?.name === 'AbortError' ? error : { red: true })
  }

  if (!respuesta.ok) {
    throw normalizarError({ estado: respuesta.status, mensaje: await leerMensaje(respuesta) })
  }

  try {
    return await respuesta.json()
  } catch (error) {
    // Una cancelación durante la lectura del cuerpo sigue siendo una cancelación
    if (error?.name === 'AbortError') throw normalizarError(error)
    // Una respuesta 2xx con un cuerpo ilegible: los datos no llegaron completos
    throw normalizarError(crearErrorDatosIncompletos(error))
  }
}

// Datos de la ruta (relativa a la API, por ejemplo "/generos"). validar es obligatorio: una función
// (datos) => boolean. Así ninguna respuesta llega a una página sin revisar
export async function obtenerJson(ruta, { signal, validar } = {}) {
  if (typeof validar !== 'function') {
    throw new TypeError(`La consulta a ${ruta} no tiene validador.`)
  }

  let datos
  try {
    datos = await conTiempoLimite((senal) => pedir(`${BASE_API}${ruta}`, senal), { signal })
  } catch (error) {
    throw normalizarError(error)
  }

  if (!validar(datos)) throw normalizarError(crearErrorDatosIncompletos())
  return datos
}
