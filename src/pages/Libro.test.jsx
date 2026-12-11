import { screen, within } from '@testing-library/react'
import { MENSAJES } from '../config/mensajes.js'
import { generos, libros, prestamos, usuarios } from '../mocks/datos.js'
import { ENDPOINT_GRAPHQL } from '../mocks/handlers.js'
import { guardarModoSimulacion, MODOS } from '../mocks/simulacion.js'
import { registrarPeticiones } from '../test/peticiones.js'
import { valorDelTermino } from '../test/definiciones.js'
import { ESPERA, renderizarRuta } from '../test/renderizar.jsx'
import { simularSoloFecha } from '../test/temporizadores.js'
import { formatearFecha } from '../utils/formato.js'
import { formatearIsbn } from '../utils/isbn.js'
import {
  copiasDelLibro,
  ESTADOS_PRESTAMO,
  estadoPrestamo,
  fechasDelPrestamo,
  prestamosDelLibro,
} from '../utils/prestamos.js'

// Detalle del libro con el cliente Apollo de la aplicación y la API GraphQL simulada real. Fecha
// fija: las fechas de los préstamos y su estado dependen del día

const HOY = '2026-12-10'

function estadoDe(prestamo) {
  return estadoPrestamo(fechasDelPrestamo(prestamo, HOY).fechaDevolucion, HOY)
}

// Un libro con préstamos vigentes y vencidos, uno sin préstamos y uno sin copias disponibles
const LIBRO_MIXTO = libros.find((libro) => {
  const estados = prestamosDelLibro(prestamos, libro.id).map(estadoDe)
  return estados.includes(ESTADOS_PRESTAMO.vigente) && estados.includes(ESTADOS_PRESTAMO.vencido)
})
const LIBRO_SIN_PRESTAMOS = libros.find((libro) => prestamosDelLibro(prestamos, libro.id).length === 0)
const LIBRO_AGOTADO = libros.find((libro) => copiasDelLibro(libro, prestamos).copiasDisponibles === 0)

function esperarLibro(libro) {
  return screen.findByRole('heading', { level: 1, name: libro.titulo }, ESPERA)
}

beforeEach(() => {
  simularSoloFecha()
  jest.setSystemTime(new Date(`${HOY}T12:00:00`))
})

afterEach(() => jest.useRealTimers())

describe('Libro', () => {
  it('muestra la sinopsis en su sección y el año de publicación', async () => {
    renderizarRuta(`/libros/${LIBRO_MIXTO.id}`)
    await esperarLibro(LIBRO_MIXTO)

    const seccion = screen.getByRole('region', { name: 'Sinopsis' })
    expect(seccion).toHaveTextContent(LIBRO_MIXTO.sinopsis)
    expect(valorDelTermino(document.body, 'Año de publicación')).toHaveTextContent(String(LIBRO_MIXTO.anioPublicacion))
  })

  it('muestra los datos del libro, sus copias y el título de la pestaña', async () => {
    renderizarRuta(`/libros/${LIBRO_MIXTO.id}`)
    await esperarLibro(LIBRO_MIXTO)

    const copias = copiasDelLibro(LIBRO_MIXTO, prestamos)
    const genero = generos.find((item) => item.id === LIBRO_MIXTO.generoId)
    expect(screen.getByText(LIBRO_MIXTO.autor)).toBeInTheDocument()
    expect(screen.getByText(formatearIsbn(LIBRO_MIXTO.isbn))).toBeInTheDocument()
    expect(screen.getByRole('link', { name: genero.nombre })).toHaveAttribute('href', `/libros?genero=${genero.id}`)
    const pagina = document.body
    expect(valorDelTermino(pagina, 'Copias en total')).toHaveTextContent(String(copias.copiasTotales))
    expect(valorDelTermino(pagina, 'Prestadas')).toHaveTextContent(String(copias.copiasPrestadas))
    expect(valorDelTermino(pagina, 'Disponibles')).toHaveTextContent(String(copias.copiasDisponibles))
    expect(document.title).toContain(LIBRO_MIXTO.titulo)
  })

  it('lista cada préstamo con el usuario, las fechas y el estado (vigente o vencido)', async () => {
    renderizarRuta(`/libros/${LIBRO_MIXTO.id}`)
    await esperarLibro(LIBRO_MIXTO)

    const filas = within(screen.getByRole('table', { name: 'Préstamos actuales del libro' })).getAllByRole('row').slice(1)
    const esperadas = prestamosDelLibro(prestamos, LIBRO_MIXTO.id).map((prestamo) => {
      const { fechaPrestamo, fechaDevolucion } = fechasDelPrestamo(prestamo, HOY)
      return [
        usuarios.find((usuario) => usuario.id === prestamo.usuarioId).nombre,
        formatearFecha(fechaPrestamo),
        formatearFecha(fechaDevolucion),
        estadoDe(prestamo) === ESTADOS_PRESTAMO.vencido ? 'Vencido' : 'Vigente',
      ]
    })
    const mostradas = filas.map((fila) =>
      [within(fila).getByRole('rowheader'), ...within(fila).getAllByRole('cell')].map((celda) => celda.textContent),
    )
    expect(mostradas).toEqual(esperadas)
  })

  it('un libro sin préstamos lo indica y uno sin copias avisa que no hay disponibles', async () => {
    renderizarRuta(`/libros/${LIBRO_SIN_PRESTAMOS.id}`)
    await esperarLibro(LIBRO_SIN_PRESTAMOS)
    expect(screen.getByText('Nadie tiene este libro en préstamo ahora.')).toBeInTheDocument()
    expect(screen.queryByRole('table')).not.toBeInTheDocument()
    expect(screen.queryByText('Sin copias disponibles')).not.toBeInTheDocument()
  })

  it('un libro sin copias disponibles lo avisa', async () => {
    renderizarRuta(`/libros/${LIBRO_AGOTADO.id}`)
    await esperarLibro(LIBRO_AGOTADO)
    expect(screen.getByText('Sin copias disponibles')).toBeInTheDocument()
  })

  it.each([
    ['inexistente', '999', MENSAJES.libroInexistente('999')],
    ['inválido', 'abc', MENSAJES.libroIdInvalido('abc')],
  ])('un id %s se informa como libro no encontrado, sin Reintentar', async (_caso, id, mensaje) => {
    renderizarRuta(`/libros/${id}`)

    expect(await screen.findByRole('heading', { level: 1, name: 'Libro no encontrado' }, ESPERA)).toBeInTheDocument()
    const alerta = screen.getByRole('alert')
    expect(alerta).toHaveTextContent(mensaje)
    expect(within(alerta).queryByRole('button', { name: 'Reintentar' })).not.toBeInTheDocument()
    expect(within(alerta).getByRole('link', { name: 'Ver los libros por género' })).toHaveAttribute('href', '/libros')
  })

  it('un id inválido no consulta la API', async () => {
    const peticiones = registrarPeticiones(ENDPOINT_GRAPHQL)
    renderizarRuta('/libros/abc')
    await screen.findByRole('heading', { level: 1, name: 'Libro no encontrado' }, ESPERA)
    expect(peticiones).toHaveLength(0)
  })

  it('si falla el servidor muestra el error y Reintentar recupera el libro', async () => {
    guardarModoSimulacion(MODOS.errorServidor)
    const { usuario } = renderizarRuta(`/libros/${LIBRO_MIXTO.id}`)

    const alerta = await screen.findByRole('alert', {}, ESPERA)
    expect(alerta).toHaveTextContent('Error del servidor')
    expect(screen.getByRole('heading', { level: 1, name: 'Libro' })).toBeInTheDocument()

    guardarModoSimulacion(MODOS.normal)
    await usuario.click(within(alerta).getByRole('button', { name: 'Reintentar' }))

    await esperarLibro(LIBRO_MIXTO)
    expect(screen.queryByRole('alert')).not.toBeInTheDocument()
  })

  it('"Volver" regresa a la página anterior del sitio', async () => {
    const genero = generos.find((item) => item.id === LIBRO_MIXTO.generoId)
    const { usuario } = renderizarRuta(`/libros/${LIBRO_MIXTO.id}`, {
      entradas: [`/libros?genero=${genero.id}`, `/libros/${LIBRO_MIXTO.id}`],
      conUbicacion: true,
    })
    await esperarLibro(LIBRO_MIXTO)

    await usuario.click(screen.getByRole('button', { name: 'Volver' }))

    // El enrutador cambia de página en una transición: la URL se actualiza cuando la página de
    // libros (de carga diferida) ya está lista, así que primero se espera la página
    await screen.findByRole('heading', { level: 2, name: genero.nombre }, ESPERA)
    expect(screen.getByRole('status', { name: 'Ubicación actual' })).toHaveTextContent(`/libros?genero=${genero.id}`)
  })

  it('"Volver" sin historial dentro del sitio lleva a los libros', async () => {
    const { usuario } = renderizarRuta(`/libros/${LIBRO_MIXTO.id}`, { conUbicacion: true })
    await esperarLibro(LIBRO_MIXTO)

    await usuario.click(screen.getByRole('button', { name: 'Volver' }))

    await screen.findByRole('heading', { level: 2, name: generos[0].nombre }, ESPERA)
    expect(screen.getByRole('status', { name: 'Ubicación actual' })).toHaveTextContent(/^\/libros$/)
  })
})
