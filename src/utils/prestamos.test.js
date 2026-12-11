import {
  copiasDelLibro,
  ESTADOS_PRESTAMO,
  estadoPrestamo,
  fechasDelPrestamo,
  ordenarPor,
  prestamosDelLibro,
  prestamosDelUsuario,
} from './prestamos.js'

const PRESTAMOS = [
  { id: 1, libroId: 10, usuarioId: 1, prestadoHaceDias: 5, plazoDias: 14 },
  { id: 2, libroId: 10, usuarioId: 2, prestadoHaceDias: 20, plazoDias: 14 },
  { id: 3, libroId: 11, usuarioId: 1, prestadoHaceDias: 1, plazoDias: 7 },
]

describe('prestamos', () => {
  it('filtra los préstamos de un libro y de un usuario', () => {
    expect(prestamosDelLibro(PRESTAMOS, 10).map((prestamo) => prestamo.id)).toEqual([1, 2])
    expect(prestamosDelUsuario(PRESTAMOS, 1).map((prestamo) => prestamo.id)).toEqual([1, 3])
    expect(prestamosDelLibro(PRESTAMOS, 99)).toEqual([])
  })

  it('las copias disponibles son las totales menos las prestadas', () => {
    expect(copiasDelLibro({ id: 10, copias: 3 }, PRESTAMOS)).toEqual({
      copiasTotales: 3,
      copiasPrestadas: 2,
      copiasDisponibles: 1,
    })
    expect(copiasDelLibro({ id: 12, copias: 2 }, PRESTAMOS)).toEqual({
      copiasTotales: 2,
      copiasPrestadas: 0,
      copiasDisponibles: 2,
    })
  })

  it('calcula las fechas desde hoy: préstamo hace N días y devolución tras el plazo', () => {
    expect(fechasDelPrestamo(PRESTAMOS[0], '2026-12-10')).toEqual({
      fechaPrestamo: '2026-12-05',
      fechaDevolucion: '2026-12-19',
    })
    expect(fechasDelPrestamo(PRESTAMOS[1], '2026-12-10')).toEqual({
      fechaPrestamo: '2026-11-20',
      fechaDevolucion: '2026-12-04',
    })
  })

  it('un préstamo vence después de su fecha de devolución; ese mismo día sigue vigente', () => {
    expect(estadoPrestamo('2026-12-09', '2026-12-10')).toBe(ESTADOS_PRESTAMO.vencido)
    expect(estadoPrestamo('2026-12-10', '2026-12-10')).toBe(ESTADOS_PRESTAMO.vigente)
    expect(estadoPrestamo('2026-12-19', '2026-12-10')).toBe(ESTADOS_PRESTAMO.vigente)
  })

  it('ordena alfabéticamente en español sin modificar la lista original', () => {
    const lista = [{ nombre: 'Óscar' }, { nombre: 'Ana' }, { nombre: 'Ñuble' }, { nombre: 'Nora' }]

    expect(ordenarPor(lista, 'nombre').map((item) => item.nombre)).toEqual(['Ana', 'Nora', 'Ñuble', 'Óscar'])
    expect(lista[0].nombre).toBe('Óscar')
  })
})
