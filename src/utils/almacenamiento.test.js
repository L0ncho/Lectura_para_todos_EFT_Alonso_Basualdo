import { ALMACENES, borrarAlmacenamiento, guardarAlmacenamiento, leerAlmacenamiento } from './almacenamiento.js'
import { CLAVE_SIMULACION, guardarModoSimulacion, leerModoSimulacion, MODOS } from '../mocks/simulacion.js'
import { crearAlmacenamiento } from '../test/almacenamiento.js'
import { definirGlobal, sustituirGlobal } from '../test/globales.js'

// Almacenamiento bloqueado como en Chrome con "No se permite guardar datos": leer la propiedad
// global (window.localStorage o window.sessionStorage) lanza SecurityError
function bloquearPropiedad(almacen) {
  definirGlobal(almacen, {
    get() {
      throw new DOMException(
        `Failed to read the '${almacen}' property from 'Window': Access is denied for this document.`,
        'SecurityError',
      )
    },
  })
}

// Almacenamiento que existe pero cuyos métodos lanzan SecurityError
function almacenamientoQueLanza() {
  const lanzar = () => {
    throw new DOMException('Access is denied for this document.', 'SecurityError')
  }
  return { getItem: lanzar, setItem: lanzar, removeItem: lanzar, clear: lanzar }
}

// Cada prueba reemplaza el almacenamiento de jsdom por uno propio (disponible, bloqueado,
// que lanza o inexistente). El setup (src/test/configuracion.js) restaura el de jsdom después
// de cada prueba con restaurarGlobales

describe.each([ALMACENES.local, ALMACENES.sesion])('%s', (almacen) => {
  it('lee, guarda y borra cuando está disponible', () => {
    sustituirGlobal(almacen, crearAlmacenamiento())

    expect(guardarAlmacenamiento(almacen, 'lecturas-prueba', 'valor')).toBe(true)
    expect(leerAlmacenamiento(almacen, 'lecturas-prueba')).toBe('valor')
    expect(leerAlmacenamiento(almacen, 'lecturas-otra')).toBeNull()

    expect(borrarAlmacenamiento(almacen, 'lecturas-prueba')).toBe(true)
    expect(leerAlmacenamiento(almacen, 'lecturas-prueba')).toBeNull()
  })

  it('si leer la propiedad global lanza SecurityError: lee null y no guarda, sin lanzar', () => {
    bloquearPropiedad(almacen)

    expect(() => globalThis[almacen]).toThrow('Access is denied')
    expect(leerAlmacenamiento(almacen, 'lecturas-prueba')).toBeNull()
    expect(guardarAlmacenamiento(almacen, 'lecturas-prueba', 'valor')).toBe(false)
    expect(borrarAlmacenamiento(almacen, 'lecturas-prueba')).toBe(false)
  })

  it('si getItem y setItem lanzan SecurityError: lee null y no guarda, sin lanzar', () => {
    sustituirGlobal(almacen, almacenamientoQueLanza())

    expect(leerAlmacenamiento(almacen, 'lecturas-prueba')).toBeNull()
    expect(guardarAlmacenamiento(almacen, 'lecturas-prueba', 'valor')).toBe(false)
    expect(borrarAlmacenamiento(almacen, 'lecturas-prueba')).toBe(false)
  })

  it('si no existe: lee null y no guarda', () => {
    sustituirGlobal(almacen, undefined)

    expect(leerAlmacenamiento(almacen, 'lecturas-prueba')).toBeNull()
    expect(guardarAlmacenamiento(almacen, 'lecturas-prueba', 'valor')).toBe(false)
    expect(borrarAlmacenamiento(almacen, 'lecturas-prueba')).toBe(false)
  })
})

describe('modo de simulación (sessionStorage)', () => {
  it('con almacenamiento disponible guarda y lee el modo', () => {
    sustituirGlobal('sessionStorage', crearAlmacenamiento())

    guardarModoSimulacion(MODOS.lenta)
    expect(sessionStorage.getItem(CLAVE_SIMULACION)).toBe(MODOS.lenta)
    expect(leerModoSimulacion()).toBe(MODOS.lenta)
  })

  it('un modo desconocido no se guarda', () => {
    guardarModoSimulacion('otro')

    expect(sessionStorage.getItem(CLAVE_SIMULACION)).toBeNull()
  })

  it('con el almacenamiento bloqueado usa "normal" y guardar no rompe', () => {
    bloquearPropiedad('sessionStorage')

    expect(leerModoSimulacion()).toBe(MODOS.normal)
    expect(() => guardarModoSimulacion(MODOS.errorServidor)).not.toThrow()
    expect(leerModoSimulacion()).toBe(MODOS.normal)
  })

  it('un valor guardado inválido se ignora', () => {
    sustituirGlobal('sessionStorage', crearAlmacenamiento())
    sessionStorage.setItem(CLAVE_SIMULACION, 'otro')

    expect(leerModoSimulacion()).toBe(MODOS.normal)
  })
})
