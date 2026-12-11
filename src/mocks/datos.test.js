import { generos, libros, prestamos, usuarios } from './datos.js'
import { LIMITE_LIBROS_POR_GENERO } from '../config/api.js'
import { esIsbn13Valido } from '../utils/isbn.js'
import { prestamosDelLibro, prestamosDelUsuario } from '../utils/prestamos.js'

// Coherencia de los datos de la API simulada: si un cambio en datos.js rompe una regla de la
// biblioteca, estas pruebas lo detectan antes de que llegue a la interfaz

function idsUnicos(lista) {
  const ids = lista.map((item) => item.id)
  return new Set(ids).size === ids.length
}

describe('datos de la biblioteca', () => {
  it('los ids de géneros, libros, usuarios y préstamos no se repiten', () => {
    expect(idsUnicos(generos)).toBe(true)
    expect(idsUnicos(libros)).toBe(true)
    expect(idsUnicos(usuarios)).toBe(true)
    expect(idsUnicos(prestamos)).toBe(true)
  })

  it('cada libro pertenece a un género existente y tiene al menos una copia', () => {
    const idsGeneros = new Set(generos.map((genero) => genero.id))

    for (const libro of libros) {
      expect(idsGeneros.has(libro.generoId)).toBe(true)
      expect(Number.isInteger(libro.copias) && libro.copias > 0).toBe(true)
    }
  })

  it('cada libro tiene un año de publicación y una sinopsis de pocas oraciones', () => {
    // El catálogo se armó en 2026: ningún libro puede ser posterior
    const ANIO_CATALOGO = 2026

    for (const libro of libros) {
      expect(Number.isInteger(libro.anioPublicacion)).toBe(true)
      expect(libro.anioPublicacion).toBeGreaterThan(1000)
      expect(libro.anioPublicacion).toBeLessThanOrEqual(ANIO_CATALOGO)
      expect(libro.sinopsis.trim().length).toBeGreaterThan(80)
      expect(libro.sinopsis.length).toBeLessThan(400)
    }
  })

  it('todos los ISBN son ISBN-13 válidos y no se repiten', () => {
    const isbns = libros.map((libro) => libro.isbn)

    expect(isbns.filter((isbn) => !esIsbn13Valido(isbn))).toEqual([])
    expect(new Set(isbns).size).toBe(isbns.length)
  })

  it('hay al menos un género con más libros que el límite, para demostrarlo', () => {
    const conMasDelLimite = generos.filter(
      (genero) => libros.filter((libro) => libro.generoId === genero.id).length > LIMITE_LIBROS_POR_GENERO,
    )
    expect(conMasDelLimite.length).toBeGreaterThan(0)
  })

  it('cada préstamo es de un libro y un usuario existentes, con un plazo positivo', () => {
    const idsLibros = new Set(libros.map((libro) => libro.id))
    const idsUsuarios = new Set(usuarios.map((usuario) => usuario.id))

    for (const prestamo of prestamos) {
      expect(idsLibros.has(prestamo.libroId)).toBe(true)
      expect(idsUsuarios.has(prestamo.usuarioId)).toBe(true)
      // Plazo positivo: la devolución siempre es posterior al préstamo
      expect(Number.isInteger(prestamo.plazoDias) && prestamo.plazoDias > 0).toBe(true)
      expect(Number.isInteger(prestamo.prestadoHaceDias) && prestamo.prestadoHaceDias >= 0).toBe(true)
    }
  })

  it('ningún libro tiene más préstamos que copias', () => {
    for (const libro of libros) {
      expect(prestamosDelLibro(prestamos, libro.id).length).toBeLessThanOrEqual(libro.copias)
    }
  })

  it('un usuario no tiene dos copias del mismo libro', () => {
    for (const usuario of usuarios) {
      const librosDelUsuario = prestamosDelUsuario(prestamos, usuario.id).map((prestamo) => prestamo.libroId)
      expect(new Set(librosDelUsuario).size).toBe(librosDelUsuario.length)
    }
  })

  it('incluye los casos que la interfaz debe mostrar', () => {
    const prestadas = (libro) => prestamosDelLibro(prestamos, libro.id).length

    // Préstamos vigentes y vencidos (vencido: más días prestado que el plazo)
    expect(prestamos.some((prestamo) => prestamo.prestadoHaceDias > prestamo.plazoDias)).toBe(true)
    expect(prestamos.some((prestamo) => prestamo.prestadoHaceDias <= prestamo.plazoDias)).toBe(true)
    // Libros sin copias disponibles y libros sin préstamos
    expect(libros.some((libro) => prestadas(libro) === libro.copias)).toBe(true)
    expect(libros.some((libro) => prestadas(libro) === 0)).toBe(true)
    // Usuarios sin libros en préstamo
    expect(usuarios.some((usuario) => prestamosDelUsuario(prestamos, usuario.id).length === 0)).toBe(true)
  })
})
