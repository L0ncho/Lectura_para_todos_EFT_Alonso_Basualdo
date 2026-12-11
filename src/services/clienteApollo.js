import { ApolloClient, ApolloLink, HttpLink, InMemoryCache } from '@apollo/client'
import { map, throwError } from 'rxjs'
import { conTiempoLimite } from './tiempoLimite.js'
import { BASE_URL } from '../config/entorno.js'
import { crearErrorDatosIncompletos } from '../utils/errores.js'
import { validarDetalleLibro, validarUsuariosConPrestamos } from '../utils/validacion.js'

// Cliente GraphQL de la aplicación. Apollo se usa solo para GraphQL: lo REST va por clienteHttp.
// Aplica los mismos criterios que el cliente REST: tiempo límite, cancelación y validación

// Relativo a la base del sitio, para que funcione también en GitHub Pages
const ENDPOINT = `${BASE_URL}graphql`

// fetch del HttpLink con tiempo límite. El plazo cubre la petición y la lectura del cuerpo: por
// eso el cuerpo se lee aquí y se entrega a Apollo en una Response nueva con el mismo código y
// encabezados. Solo el rechazo de fetch es una falla de red (red: true); una cancelación pasa tal
// cual. fetch se lee en cada llamada, así las pruebas usan el fetch interceptado por MSW
async function fetchConTiempoLimite(url, opciones) {
  return conTiempoLimite(
    async (signal) => {
      let respuesta
      try {
        respuesta = await fetch(url, { ...opciones, signal })
      } catch (error) {
        if (error?.name === 'AbortError') throw error
        throw Object.assign(new Error('No se pudo conectar con el servidor.', { cause: error }), {
          red: true,
        })
      }

      const cuerpo = await respuesta.text()
      return new Response(cuerpo, {
        status: respuesta.status,
        statusText: respuesta.statusText,
        headers: respuesta.headers,
      })
    },
    { signal: opciones.signal },
  )
}

// Validador de cada operación, por su nombre
const VALIDADORES = {
  DetalleLibro: (data) => validarDetalleLibro(data?.libro),
  UsuariosConPrestamos: (data) => validarUsuariosConPrestamos(data?.usuarios),
}

// Una operación sin validador se rechaza antes de enviarla: ninguna respuesta llega a una página
// sin revisar. El resultado se valida antes de que Apollo lo escriba en la caché, así un dato
// inválido nunca entra en ella. Con el arreglo errors no se valida: Apollo lo entrega como
// CombinedGraphQLErrors (por ejemplo, libro null con NOT_FOUND sigue siendo "no encontrado")
const enlaceValidacion = new ApolloLink((operation, forward) => {
  const validar = VALIDADORES[operation.operationName]
  if (!validar) {
    return throwError(() => new Error(`La operación GraphQL «${operation.operationName}» no tiene validador.`))
  }

  return forward(operation).pipe(
    map((resultado) => {
      const tieneErrores = Array.isArray(resultado.errors) && resultado.errors.length > 0
      if (!tieneErrores && !validar(resultado.data)) throw crearErrorDatosIncompletos()
      return resultado
    }),
  )
})

// Crea un cliente con su propia caché. La aplicación usa uno solo (clienteApollo); las pruebas
// crean uno nuevo para partir con la caché vacía
export function crearClienteApollo() {
  return new ApolloClient({
    link: ApolloLink.from([enlaceValidacion, new HttpLink({ uri: ENDPOINT, fetch: fetchConTiempoLimite })]),
    // Caché normalizada por tipo e id (Libro:7, Usuario:3, Prestamo:12)
    cache: new InMemoryCache({
      typePolicies: {
        Genero: { keyFields: ['id'] },
        Libro: { keyFields: ['id'] },
        Usuario: { keyFields: ['id'] },
        Prestamo: { keyFields: ['id'] },
      },
    }),
    // Cada visita consulta al servidor, igual que REST: así una falla elegida en el selector de
    // simulación se ve siempre, también en una página ya visitada
    defaultOptions: {
      watchQuery: { fetchPolicy: 'network-only' },
      query: { fetchPolicy: 'network-only' },
    },
  })
}

export const clienteApollo = crearClienteApollo()

// Deja un cliente (por defecto, el de la aplicación) con la caché vacía, como recién creado.
// clearStore no repite las consultas activas. Lo usa el setup de las pruebas entre una prueba y
// otra; la aplicación no lo necesita
export async function reiniciarClienteApollo(cliente = clienteApollo) {
  await cliente.clearStore()
}
