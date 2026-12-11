import { screen, waitFor, within } from '@testing-library/react'
import { http, HttpResponse } from 'msw'
import { LIMITE_LIBROS_POR_GENERO } from '../config/api.js'
import { MENSAJES } from '../config/mensajes.js'
import { generos, libros, prestamos, usuarios } from '../mocks/datos.js'
import { API } from '../mocks/handlers.js'
import { guardarModoSimulacion, MODOS } from '../mocks/simulacion.js'
import { valorDelTermino } from '../test/definiciones.js'
import { registrarPeticiones } from '../test/peticiones.js'
import { ESPERA, renderizarRuta } from '../test/renderizar.jsx'
import { server } from '../test/servidor.js'
import { textoCantidadLibros } from '../utils/biblioteca.js'
import { formatearIsbn } from '../utils/isbn.js'
import { copiasDelLibro, ordenarPor, prestamosDelLibro } from '../utils/prestamos.js'

// Página de libros por género con la API REST simulada real. Los valores esperados salen de los
// datos del mock y de las utilidades

function librosDelGenero(generoId) {
  return ordenarPor(
    libros.filter((libro) => libro.generoId === generoId),
    'titulo',
  )
}

const [PRIMER_GENERO, SEGUNDO_GENERO] = generos
const GENERO_GRANDE = generos.find((genero) => librosDelGenero(genero.id).length > LIMITE_LIBROS_POR_GENERO)

// Espera a que terminen de cargar los libros del género y devuelve sus tarjetas
async function esperarLibros(genero) {
  await screen.findByRole('heading', { level: 2, name: genero.nombre }, ESPERA)
  return screen.getAllByRole('article')
}

function titulosDe(tarjetas) {
  return tarjetas.map((tarjeta) => within(tarjeta).getByRole('heading', { level: 3 }).textContent)
}

function ubicacion() {
  return screen.getByRole('status', { name: 'Ubicación actual' })
}

describe('Libros', () => {
  it('sin género en la URL muestra el primer género con sus libros', async () => {
    renderizarRuta('/libros')

    expect(await screen.findByRole('heading', { level: 1, name: 'Libros por género' }, ESPERA)).toBeInTheDocument()
    const tarjetas = await esperarLibros(PRIMER_GENERO)

    const esperados = librosDelGenero(PRIMER_GENERO.id).slice(0, LIMITE_LIBROS_POR_GENERO)
    expect(titulosDe(tarjetas)).toEqual(esperados.map((libro) => libro.titulo))
    expect(screen.getByRole('radio', { name: `${PRIMER_GENERO.nombre} (${librosDelGenero(PRIMER_GENERO.id).length})` })).toBeChecked()
  })

  it('el filtro ofrece cada género con su cantidad de libros', async () => {
    renderizarRuta('/libros')
    await esperarLibros(PRIMER_GENERO)

    expect(screen.getAllByRole('radio')).toHaveLength(generos.length)
    for (const genero of generos) {
      expect(
        screen.getByRole('radio', { name: `${genero.nombre} (${librosDelGenero(genero.id).length})` }),
      ).toBeInTheDocument()
    }
  })

  it(`un género con más de ${LIMITE_LIBROS_POR_GENERO} libros muestra solo ${LIMITE_LIBROS_POR_GENERO} e indica el total`, async () => {
    renderizarRuta(`/libros?genero=${GENERO_GRANDE.id}`)
    const tarjetas = await esperarLibros(GENERO_GRANDE)

    const total = librosDelGenero(GENERO_GRANDE.id).length
    expect(tarjetas).toHaveLength(LIMITE_LIBROS_POR_GENERO)
    expect(screen.getByText(textoCantidadLibros(LIMITE_LIBROS_POR_GENERO, total))).toBeInTheDocument()
  })

  it('cada tarjeta muestra autor, ISBN, copias y quiénes tienen el libro', async () => {
    renderizarRuta(`/libros?genero=${GENERO_GRANDE.id}`)
    await esperarLibros(GENERO_GRANDE)

    const mostrados = librosDelGenero(GENERO_GRANDE.id).slice(0, LIMITE_LIBROS_POR_GENERO)
    for (const libro of mostrados) {
      // Cada tarjeta lleva el título del libro como nombre accesible
      const articulo = screen.getByRole('article', { name: libro.titulo })
      const tarjeta = within(articulo)
      const valor = (termino) => valorDelTermino(articulo, termino)
      const copias = copiasDelLibro(libro, prestamos)
      expect(tarjeta.getByText(libro.autor)).toBeInTheDocument()
      expect(tarjeta.getByText(formatearIsbn(libro.isbn))).toBeInTheDocument()
      expect(valor('Prestadas')).toHaveTextContent(String(copias.copiasPrestadas))
      expect(valor('Disponibles')).toHaveTextContent(
        `${copias.copiasDisponibles} de ${copias.copiasTotales}`,
      )
      const nombres = prestamosDelLibro(prestamos, libro.id).map(
        (prestamo) => usuarios.find((usuario) => usuario.id === prestamo.usuarioId).nombre,
      )
      for (const nombre of nombres) expect(tarjeta.getByText(nombre)).toBeInTheDocument()
      if (nombres.length === 0) expect(tarjeta.getByText('Nadie lo tiene prestado ahora.')).toBeInTheDocument()
      if (copias.copiasDisponibles === 0) expect(tarjeta.getByText('Sin copias disponibles')).toBeInTheDocument()
    }
  })

  it('al elegir otro género lo deja en la URL y muestra sus libros', async () => {
    const { usuario } = renderizarRuta('/libros', { conUbicacion: true })
    await esperarLibros(PRIMER_GENERO)

    await usuario.click(screen.getByRole('radio', { name: new RegExp(`^${SEGUNDO_GENERO.nombre} `) }))

    expect(ubicacion()).toHaveTextContent(`/libros?genero=${SEGUNDO_GENERO.id}`)
    const tarjetas = await esperarLibros(SEGUNDO_GENERO)
    expect(titulosDe(tarjetas)).toEqual(
      librosDelGenero(SEGUNDO_GENERO.id).slice(0, LIMITE_LIBROS_POR_GENERO).map((libro) => libro.titulo),
    )
  })

  it('con el género en la URL pide los libros sin esperar la lista de géneros', async () => {
    const peticionesLibros = registrarPeticiones(`${API}/libros`)
    // Los géneros nunca responden
    server.use(http.get(`${API}/generos`, () => new Promise(() => {})))

    renderizarRuta(`/libros?genero=${SEGUNDO_GENERO.id}`)

    await esperarLibros(SEGUNDO_GENERO)
    expect(peticionesLibros).toHaveLength(1)
    expect(screen.getByText('Cargando géneros…')).toBeInTheDocument()
  })

  it('"Ver préstamos" lleva al detalle del libro', async () => {
    const { usuario } = renderizarRuta(`/libros?genero=${PRIMER_GENERO.id}`)
    const [primero] = librosDelGenero(PRIMER_GENERO.id)
    await esperarLibros(PRIMER_GENERO)

    await usuario.click(screen.getByRole('link', { name: `Ver préstamos de ${primero.titulo}` }))

    expect(await screen.findByRole('heading', { level: 1, name: primero.titulo }, ESPERA)).toBeInTheDocument()
  })

  it('un género inexistente en la URL se informa como no encontrado, sin Reintentar', async () => {
    const { usuario } = renderizarRuta('/libros?genero=terror', { conUbicacion: true })

    const alerta = await screen.findByRole('alert', {}, ESPERA)
    expect(alerta).toHaveTextContent('No encontrado')
    expect(alerta).toHaveTextContent(MENSAJES.generoInexistente('terror'))
    expect(within(alerta).queryByRole('button', { name: 'Reintentar' })).not.toBeInTheDocument()
    await waitFor(() => expect(screen.getAllByRole('radio')).toHaveLength(generos.length), ESPERA)
    expect(screen.getAllByRole('radio').some((radio) => radio.checked)).toBe(false)

    await usuario.click(within(alerta).getByRole('link', { name: 'Ver los géneros disponibles' }))
    expect(ubicacion()).toHaveTextContent(/^\/libros$/)
    await esperarLibros(PRIMER_GENERO)
  })

  it('si fallan los géneros muestra el error y Reintentar los recupera', async () => {
    guardarModoSimulacion(MODOS.errorServidor)
    const { usuario } = renderizarRuta('/libros')

    const alerta = await screen.findByRole('alert', {}, ESPERA)
    expect(alerta).toHaveTextContent('Error del servidor')
    expect(alerta).toHaveTextContent(MENSAJES.servidor)
    expect(screen.queryByRole('article')).not.toBeInTheDocument()

    guardarModoSimulacion(MODOS.normal)
    await usuario.click(within(alerta).getByRole('button', { name: 'Reintentar' }))

    await esperarLibros(PRIMER_GENERO)
    expect(screen.queryByRole('alert')).not.toBeInTheDocument()
  })

  it('si fallan los libros, el filtro sigue visible y Reintentar los recupera', async () => {
    server.use(http.get(`${API}/libros`, () => HttpResponse.error(), { once: true }))
    const { usuario } = renderizarRuta(`/libros?genero=${PRIMER_GENERO.id}`)

    const alerta = await screen.findByRole('alert', {}, ESPERA)
    expect(alerta).toHaveTextContent('Sin conexión')
    expect(await screen.findAllByRole('radio', {}, ESPERA)).toHaveLength(generos.length)

    await usuario.click(within(alerta).getByRole('button', { name: 'Reintentar' }))

    await esperarLibros(PRIMER_GENERO)
  })

  it('una respuesta de libros inválida se informa como datos incompletos', async () => {
    server.use(http.get(`${API}/libros`, () => HttpResponse.json({ libros: 'no es una lista' })))
    renderizarRuta(`/libros?genero=${PRIMER_GENERO.id}`)

    expect(await screen.findByRole('alert', {}, ESPERA)).toHaveTextContent('Datos incompletos')
  })

  it('un género sin libros muestra su aviso', async () => {
    server.use(
      http.get(`${API}/libros`, () =>
        HttpResponse.json({ genero: { id: 'vacio', nombre: 'Vacío' }, total: 0, libros: [] }),
      ),
    )
    renderizarRuta('/libros?genero=vacio')
    expect(await screen.findByText('Sin libros en este género', {}, ESPERA)).toBeInTheDocument()
    expect(screen.getByText(textoCantidadLibros(0, 0))).toBeInTheDocument()
  })

  it('una biblioteca sin géneros muestra su aviso y no pide libros', async () => {
    const peticionesLibros = registrarPeticiones(`${API}/libros`)
    server.use(http.get(`${API}/generos`, () => HttpResponse.json([])))
    renderizarRuta('/libros')

    expect(await screen.findByText('Sin géneros disponibles', {}, ESPERA)).toBeInTheDocument()
    expect(peticionesLibros).toHaveLength(0)
  })
})
