import {
  validarDetalleLibro,
  validarGeneros,
  validarLibrosDelGenero,
  validarUsuariosConPrestamos,
} from './validacion.js'
import { LIMITE_LIBROS_POR_GENERO } from '../config/api.js'
import { generos } from '../mocks/datos.js'
import { API, ENDPOINT_GRAPHQL } from '../mocks/handlers.js'
import { DETALLE_LIBRO, USUARIOS_CON_PRESTAMOS } from '../services/consultas.js'

// Los casos válidos son las respuestas reales de la API simulada; los inválidos, copias de ellas
// con un cambio. Así los validadores se prueban contra la misma forma que reciben las páginas

async function pedirRest(ruta) {
  return (await fetch(`${API}${ruta}`)).json()
}

async function pedirGraphql(consulta, variables) {
  const respuesta = await fetch(ENDPOINT_GRAPHQL, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ query: consulta.loc.source.body, variables }),
  })
  return (await respuesta.json()).data
}

// Copia de valor con el cambio que aplica modificar
function conCambio(valor, modificar) {
  const copia = structuredClone(valor)
  modificar(copia)
  return copia
}

let respuestaGeneros
let librosPorGenero
let libroConPrestamos
let usuarios

beforeAll(async () => {
  respuestaGeneros = await pedirRest('/generos')
  librosPorGenero = await Promise.all(generos.map((genero) => pedirRest(`/libros?genero=${genero.id}`)))
  usuarios = (await pedirGraphql(USUARIOS_CON_PRESTAMOS)).usuarios
  const idPrestado = usuarios.find((usuario) => usuario.prestamos.length > 0).prestamos[0].libro.id
  libroConPrestamos = (await pedirGraphql(DETALLE_LIBRO, { id: String(idPrestado) })).libro
})

describe('validarGeneros', () => {
  it('acepta la respuesta de la API y una lista vacía', () => {
    expect(validarGeneros(respuestaGeneros)).toBe(true)
    expect(validarGeneros([])).toBe(true)
  })

  it.each([
    ['no es una lista', () => ({ generos: [] })],
    ['un género sin nombre', (lista) => conCambio(lista, (copia) => delete copia[0].nombre)],
    ['un id vacío', (lista) => conCambio(lista, (copia) => (copia[0].id = ' '))],
    ['un total negativo', (lista) => conCambio(lista, (copia) => (copia[0].totalLibros = -1))],
  ])('rechaza %s', (_caso, crear) => {
    expect(validarGeneros(crear(respuestaGeneros))).toBe(false)
  })
})

describe('validarLibrosDelGenero', () => {
  it('acepta la respuesta de la API de cada género', () => {
    for (const respuesta of librosPorGenero) expect(validarLibrosDelGenero(respuesta)).toBe(true)
  })

  // Un género con más libros que el límite y un libro con copias prestadas
  function respuestaGrande() {
    return librosPorGenero.find((respuesta) => respuesta.total > LIMITE_LIBROS_POR_GENERO)
  }
  function indiceConPrestamo(respuesta) {
    return respuesta.libros.findIndex((libro) => libro.copiasPrestadas > 0)
  }

  it.each([
    ['sin el género', (datos) => conCambio(datos, (copia) => delete copia.genero)],
    ['un total que no es entero', (datos) => conCambio(datos, (copia) => (copia.total = '13'))],
    ['más libros que el límite', (datos) =>
      conCambio(datos, (copia) => copia.libros.push(copia.libros[0]))],
    ['más libros que el total', (datos) => conCambio(datos, (copia) => (copia.total = copia.libros.length - 1))],
    ['un ISBN con el dígito verificador incorrecto', (datos) =>
      conCambio(datos, (copia) => {
        const isbn = copia.libros[0].isbn
        copia.libros[0].isbn = `${isbn.slice(0, 12)}${(Number(isbn[12]) + 1) % 10}`
      })],
    ['copias que no cuadran', (datos) =>
      conCambio(datos, (copia) => (copia.libros[0].copiasDisponibles += 1))],
    ['un prestatario de menos', (datos) =>
      conCambio(datos, (copia) => copia.libros[indiceConPrestamo(copia)].usuariosConPrestamo.pop())],
    ['un prestatario sin nombre', (datos) =>
      conCambio(datos, (copia) => delete copia.libros[indiceConPrestamo(copia)].usuariosConPrestamo[0].nombre)],
  ])('rechaza %s', (_caso, crear) => {
    expect(validarLibrosDelGenero(crear(respuestaGrande()))).toBe(false)
  })
})

describe('validarDetalleLibro', () => {
  it('acepta la respuesta de la API, con préstamos', () => {
    expect(libroConPrestamos.prestamos.length).toBeGreaterThan(0)
    expect(validarDetalleLibro(libroConPrestamos)).toBe(true)
  })

  it.each([
    ['null (libro inexistente)', () => null],
    ['sin autor', (libro) => conCambio(libro, (copia) => delete copia.autor)],
    ['sin sinopsis', (libro) => conCambio(libro, (copia) => (copia.sinopsis = ''))],
    ['un año de publicación en texto', (libro) => conCambio(libro, (copia) => (copia.anioPublicacion = '1937'))],
    ['un género sin id', (libro) => conCambio(libro, (copia) => delete copia.genero.id)],
    ['un préstamo de menos', (libro) => conCambio(libro, (copia) => copia.prestamos.pop())],
    ['una fecha con otro formato', (libro) =>
      conCambio(libro, (copia) => (copia.prestamos[0].fechaPrestamo = '10/12/2026'))],
    ['una fecha que no existe', (libro) =>
      conCambio(libro, (copia) => (copia.prestamos[0].fechaDevolucion = '2026-02-30'))],
    ['un mes fuera de rango', (libro) =>
      conCambio(libro, (copia) => (copia.prestamos[0].fechaDevolucion = '2026-13-01'))],
    ['un día fuera de rango', (libro) =>
      conCambio(libro, (copia) => (copia.prestamos[0].fechaPrestamo = '2026-01-32'))],
    ['una devolución anterior al préstamo', (libro) =>
      conCambio(libro, (copia) => {
        copia.prestamos[0].fechaDevolucion = '2000-01-01'
      })],
    ['un préstamo sin usuario', (libro) => conCambio(libro, (copia) => delete copia.prestamos[0].usuario)],
  ])('rechaza %s', (_caso, crear) => {
    expect(validarDetalleLibro(crear(libroConPrestamos))).toBe(false)
  })
})

describe('validarUsuariosConPrestamos', () => {
  it('acepta la respuesta de la API, con usuarios sin préstamos', () => {
    expect(usuarios.some((usuario) => usuario.prestamos.length === 0)).toBe(true)
    expect(validarUsuariosConPrestamos(usuarios)).toBe(true)
  })

  function indiceConPrestamo(lista) {
    return lista.findIndex((usuario) => usuario.prestamos.length > 0)
  }

  it.each([
    ['no es una lista', () => null],
    ['un id de usuario no entero', (lista) => conCambio(lista, (copia) => (copia[0].id = '1'))],
    ['un usuario sin préstamos (campo ausente)', (lista) => conCambio(lista, (copia) => delete copia[0].prestamos)],
    ['un préstamo sin libro', (lista) =>
      conCambio(lista, (copia) => delete copia[indiceConPrestamo(copia)].prestamos[0].libro)],
    ['un libro con un ISBN inválido', (lista) =>
      conCambio(lista, (copia) => (copia[indiceConPrestamo(copia)].prestamos[0].libro.isbn = '123'))],
  ])('rechaza %s', (_caso, crear) => {
    expect(validarUsuariosConPrestamos(crear(usuarios))).toBe(false)
  })
})
