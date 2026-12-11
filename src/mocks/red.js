import { delay, HttpResponse } from 'msw'
import { leerModoSimulacion, MODOS } from './simulacion.js'
import { MENSAJES } from '../config/mensajes.js'

// Simulación de la red, común a REST y GraphQL: la demora de cada respuesta y las fallas que se
// eligen en el selector del pie

// Demoras en milisegundos. En el navegador imitan una red real; las pruebas de Jest las reducen con
// configurarDemoras (src/test/configuracion.js) para que la suite sea rápida
export const DEMORAS_NAVEGADOR = { minima: 400, maxima: 900, lenta: 4000 }
let demoras = { ...DEMORAS_NAVEGADOR }

export function configurarDemoras(cambios) {
  demoras = { ...DEMORAS_NAVEGADOR, ...cambios }
}

function demoraNormal() {
  return demoras.minima + Math.floor(Math.random() * (demoras.maxima - demoras.minima + 1))
}

// Lee el modo del selector, espera la demora que corresponde y devuelve el modo. Cada API arma
// después su propia respuesta de falla. En el modo "sin respuesta" la espera nunca termina: el
// cliente la corta con su tiempo límite. modo permite simular la red sin falla (solo la demora
// normal) aunque haya una activa: así responden una petición inválida o un recurso inexistente
export async function esperarRed(modo = leerModoSimulacion()) {
  if (modo === MODOS.sinRespuesta) await delay('infinite')
  await delay(modo === MODOS.lenta ? demoras.lenta : demoraNormal())
  return modo
}

// Respuesta REST para los modos de falla; null si la petición debe responderse normal
export function respuestaFallaRest(modo) {
  if (modo === MODOS.sinConexion) return HttpResponse.error()
  if (modo === MODOS.errorServidor) {
    return HttpResponse.json({ mensaje: MENSAJES.servidor }, { status: 500 })
  }
  return null
}

// Respuesta GraphQL para los modos de falla; null si la petición debe responderse normal.
// El error del servidor es un 500 con el arreglo errors y su extensions.code
export function respuestaFallaGraphql(modo) {
  if (modo === MODOS.sinConexion) return HttpResponse.error()
  if (modo === MODOS.errorServidor) {
    return HttpResponse.json(
      { errors: [{ message: MENSAJES.servidor, extensions: { code: 'INTERNAL_SERVER_ERROR' } }] },
      { status: 500 },
    )
  }
  return null
}
