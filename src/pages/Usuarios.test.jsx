import { screen, within } from '@testing-library/react'
import { graphql, HttpResponse } from 'msw'
import { libros, prestamos, usuarios } from '../mocks/datos.js'
import { guardarModoSimulacion, MODOS } from '../mocks/simulacion.js'
import { valorDelTermino } from '../test/definiciones.js'
import { ESPERA, renderizarRuta } from '../test/renderizar.jsx'
import { server } from '../test/servidor.js'
import { simularSoloFecha } from '../test/temporizadores.js'
import { formatearCantidad, formatearFecha } from '../utils/formato.js'
import { formatearIsbn } from '../utils/isbn.js'
import {
  ESTADOS_PRESTAMO,
  estadoPrestamo,
  fechasDelPrestamo,
  ordenarPor,
  prestamosDelUsuario,
} from '../utils/prestamos.js'

// Página de usuarios con el cliente Apollo de la aplicación y la API GraphQL simulada real. Fecha
// fija: las fechas de los préstamos y su estado dependen del día

const HOY = '2026-12-10'

function estadoDe(prestamo) {
  return estadoPrestamo(fechasDelPrestamo(prestamo, HOY).fechaDevolucion, HOY)
}

const USUARIO_CON_PRESTAMOS = usuarios.find((usuario) => prestamosDelUsuario(prestamos, usuario.id).length > 1)
const USUARIO_SIN_PRESTAMOS = usuarios.find((usuario) => prestamosDelUsuario(prestamos, usuario.id).length === 0)

async function esperarUsuarios() {
  await screen.findByRole('heading', { level: 2, name: USUARIO_CON_PRESTAMOS.nombre }, ESPERA)
}

// Tarjeta (article) del usuario, la que tiene su nombre como título
function tarjetaDe(usuario) {
  return screen
    .getAllByRole('article')
    .find((tarjeta) => within(tarjeta).queryByRole('heading', { level: 2, name: usuario.nombre }))
}

beforeEach(() => {
  simularSoloFecha()
  jest.setSystemTime(new Date(`${HOY}T12:00:00`))
})

afterEach(() => jest.useRealTimers())

describe('Usuarios', () => {
  it('muestra el resumen y a cada usuario por nombre', async () => {
    renderizarRuta('/usuarios')
    await esperarUsuarios()

    const vencidos = prestamos.filter((prestamo) => estadoDe(prestamo) === ESTADOS_PRESTAMO.vencido).length
    const pagina = document.body
    expect(valorDelTermino(pagina, 'Usuarios')).toHaveTextContent(new RegExp(`^${usuarios.length}$`))
    expect(valorDelTermino(pagina, 'Libros prestados')).toHaveTextContent(new RegExp(`^${prestamos.length}$`))
    expect(valorDelTermino(pagina, 'Préstamos vencidos')).toHaveTextContent(new RegExp(`^${vencidos}$`))
    expect(screen.getAllByRole('heading', { level: 2 }).map((titulo) => titulo.textContent)).toEqual(
      ordenarPor(usuarios, 'nombre').map((usuario) => usuario.nombre),
    )
    expect(document.title).toContain('Usuarios y préstamos')
  })

  it('cada préstamo muestra el libro, su autor e ISBN, las fechas y el estado', async () => {
    renderizarRuta('/usuarios')
    await esperarUsuarios()

    const tarjeta = within(tarjetaDe(USUARIO_CON_PRESTAMOS))
    const propios = prestamosDelUsuario(prestamos, USUARIO_CON_PRESTAMOS.id)
    expect(tarjeta.getByText(`${formatearCantidad(propios.length, 'libro', 'libros')} en préstamo`)).toBeInTheDocument()

    const filas = tarjeta.getAllByRole('row').slice(1)
    const mostradas = filas.map((fila) =>
      [within(fila).getByRole('rowheader'), ...within(fila).getAllByRole('cell')].map((celda) => celda.textContent),
    )
    const esperadas = propios.map((prestamo) => {
      const libro = libros.find((item) => item.id === prestamo.libroId)
      const { fechaPrestamo, fechaDevolucion } = fechasDelPrestamo(prestamo, HOY)
      return [
        libro.titulo,
        libro.autor,
        formatearIsbn(libro.isbn),
        formatearFecha(fechaPrestamo),
        formatearFecha(fechaDevolucion),
        estadoDe(prestamo) === ESTADOS_PRESTAMO.vencido ? 'Vencido' : 'Vigente',
      ]
    })
    expect(mostradas).toEqual(expect.arrayContaining(esperadas))
    expect(mostradas).toHaveLength(esperadas.length)
  })

  it('un usuario sin préstamos lo indica, sin tabla', async () => {
    renderizarRuta('/usuarios')
    await esperarUsuarios()

    const tarjeta = within(tarjetaDe(USUARIO_SIN_PRESTAMOS))
    expect(tarjeta.getByText('Sin libros en préstamo')).toBeInTheDocument()
    expect(tarjeta.queryByRole('table')).not.toBeInTheDocument()
  })

  it('el título de un libro lleva a su detalle', async () => {
    const { usuario } = renderizarRuta('/usuarios')
    await esperarUsuarios()
    const libro = libros.find((item) => item.id === prestamosDelUsuario(prestamos, USUARIO_CON_PRESTAMOS.id)[0].libroId)

    await usuario.click(within(tarjetaDe(USUARIO_CON_PRESTAMOS)).getByRole('link', { name: libro.titulo }))

    expect(await screen.findByRole('heading', { level: 1, name: libro.titulo }, ESPERA)).toBeInTheDocument()
  })

  it('sin conexión muestra el error y Reintentar recupera la lista', async () => {
    guardarModoSimulacion(MODOS.sinConexion)
    const { usuario } = renderizarRuta('/usuarios')

    const alerta = await screen.findByRole('alert', {}, ESPERA)
    expect(alerta).toHaveTextContent('Sin conexión')

    guardarModoSimulacion(MODOS.normal)
    await usuario.click(within(alerta).getByRole('button', { name: 'Reintentar' }))

    await esperarUsuarios()
    expect(screen.queryByRole('alert')).not.toBeInTheDocument()
  })

  it('una respuesta inválida se informa como datos incompletos', async () => {
    server.use(graphql.query('UsuariosConPrestamos', () => HttpResponse.json({ data: { usuarios: [{ id: 1 }] } })))
    renderizarRuta('/usuarios')

    expect(await screen.findByRole('alert', {}, ESPERA)).toHaveTextContent('Datos incompletos')
  })

  it('sin usuarios muestra su aviso', async () => {
    server.use(graphql.query('UsuariosConPrestamos', () => HttpResponse.json({ data: { usuarios: [] } })))
    renderizarRuta('/usuarios')

    expect(await screen.findByText('Sin usuarios', {}, ESPERA)).toBeInTheDocument()
  })
})
