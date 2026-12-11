import { ApolloProvider } from '@apollo/client/react'
import { crearClienteApollo } from '../services/clienteApollo.js'

// Envoltorio para renderHook con un cliente Apollo nuevo (caché vacía), el mismo que usa la
// aplicación. Devuelve { wrapper, cliente }
export function envolverConApollo() {
  const cliente = crearClienteApollo()
  function wrapper({ children }) {
    return <ApolloProvider client={cliente}>{children}</ApolloProvider>
  }
  return { wrapper, cliente }
}
