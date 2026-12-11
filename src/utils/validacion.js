import { LIMITE_LIBROS_POR_GENERO } from '../config/api.js'
import { esIsbn13Valido } from './isbn.js'

// Validación de las respuestas de la API antes de usarlas. Se revisan los campos que usan las
// páginas y su tipo; los campos extra (como __typename) se ignoran. Cada función devuelve true o
// false: los clientes convierten un false en el error "datos-incompletos", así una página nunca
// recibe datos parciales

function esObjeto(valor) {
  return typeof valor === 'object' && valor !== null && !Array.isArray(valor)
}

function esTexto(valor) {
  return typeof valor === 'string' && valor.trim() !== ''
}

function esEnteroPositivo(valor) {
  return Number.isInteger(valor) && valor > 0
}

// Los ids de la API son enteros positivos
const esIdValido = esEnteroPositivo

function esEnteroNoNegativo(valor) {
  return Number.isInteger(valor) && valor >= 0
}

function esListaDe(valor, validarElemento) {
  return Array.isArray(valor) && valor.every(validarElemento)
}

// Fecha AAAA-MM-DD que corresponde a un día real. Un mes o día fuera de rango ("2026-13-01")
// da una fecha inválida; uno que se desborda ("2026-02-30") pasa al mes siguiente y no coincide
function esFechaIso(valor) {
  if (typeof valor !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(valor)) return false
  const fecha = new Date(`${valor}T00:00:00Z`)
  return !Number.isNaN(fecha.getTime()) && fecha.toISOString().startsWith(valor)
}

// Revisa que objeto tenga cada campo del esquema con el tipo que corresponde
function cumpleEsquema(objeto, esquema) {
  return esObjeto(objeto) && Object.entries(esquema).every(([campo, validar]) => validar(objeto[campo]))
}

const ESQUEMA_GENERO = { id: esTexto, nombre: esTexto }

const ESQUEMA_USUARIO = { id: esIdValido, nombre: esTexto }

const ESQUEMA_LIBRO = {
  id: esIdValido,
  titulo: esTexto,
  autor: esTexto,
  isbn: esIsbn13Valido,
}

const ESQUEMA_COPIAS = {
  copiasTotales: esEnteroNoNegativo,
  copiasPrestadas: esEnteroNoNegativo,
  copiasDisponibles: esEnteroNoNegativo,
}

// Las copias cuadran (prestadas + disponibles = totales) y hay un prestatario por copia prestada
function copiasCuadran(libro, prestatarios) {
  return (
    libro.copiasPrestadas + libro.copiasDisponibles === libro.copiasTotales &&
    prestatarios.length === libro.copiasPrestadas
  )
}

// La devolución no puede ser anterior al préstamo (las fechas AAAA-MM-DD se comparan como texto)
function esPrestamoValido(prestamo, relacionado) {
  return (
    cumpleEsquema(prestamo, {
      id: esIdValido,
      fechaPrestamo: esFechaIso,
      fechaDevolucion: esFechaIso,
      ...relacionado,
    }) && prestamo.fechaPrestamo <= prestamo.fechaDevolucion
  )
}

function esLibroDelListado(libro) {
  return (
    cumpleEsquema(libro, {
      ...ESQUEMA_LIBRO,
      ...ESQUEMA_COPIAS,
      usuariosConPrestamo: (valor) => esListaDe(valor, (usuario) => cumpleEsquema(usuario, ESQUEMA_USUARIO)),
    }) && copiasCuadran(libro, libro.usuariosConPrestamo)
  )
}

// GET /api/generos: cada género con la cantidad de libros que tiene
export function validarGeneros(datos) {
  return esListaDe(datos, (genero) =>
    cumpleEsquema(genero, { ...ESQUEMA_GENERO, totalLibros: esEnteroNoNegativo }),
  )
}

// GET /api/libros?genero=...: { genero, total, libros }. Nunca llegan más libros que el límite
// ni más que el total del género
export function validarLibrosDelGenero(datos) {
  return (
    cumpleEsquema(datos, {
      genero: (valor) => cumpleEsquema(valor, ESQUEMA_GENERO),
      total: esEnteroNoNegativo,
      libros: (valor) => esListaDe(valor, esLibroDelListado),
    }) &&
    datos.libros.length <= Math.min(datos.total, LIMITE_LIBROS_POR_GENERO)
  )
}

// Consulta GraphQL DetalleLibro (data.libro): el libro con su año de publicación, su sinopsis,
// sus copias y sus préstamos actuales, cada uno con el usuario que lo tiene
export function validarDetalleLibro(libro) {
  return (
    cumpleEsquema(libro, {
      ...ESQUEMA_LIBRO,
      anioPublicacion: esEnteroPositivo,
      sinopsis: esTexto,
      ...ESQUEMA_COPIAS,
      genero: (valor) => cumpleEsquema(valor, ESQUEMA_GENERO),
      prestamos: (valor) =>
        esListaDe(valor, (prestamo) =>
          esPrestamoValido(prestamo, { usuario: (usuario) => cumpleEsquema(usuario, ESQUEMA_USUARIO) }),
        ),
    }) && copiasCuadran(libro, libro.prestamos)
  )
}

// Consulta GraphQL UsuariosConPrestamos (data.usuarios): cada usuario con sus préstamos y el libro
// de cada uno. Un usuario sin préstamos trae la lista vacía
export function validarUsuariosConPrestamos(usuarios) {
  return esListaDe(usuarios, (usuario) =>
    cumpleEsquema(usuario, {
      ...ESQUEMA_USUARIO,
      prestamos: (valor) =>
        esListaDe(valor, (prestamo) =>
          esPrestamoValido(prestamo, { libro: (libro) => cumpleEsquema(libro, ESQUEMA_LIBRO) }),
        ),
    }),
  )
}
