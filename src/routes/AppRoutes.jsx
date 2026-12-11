import { lazy } from 'react'
import { Route, Routes } from 'react-router'
import Layout from '../components/Layout.jsx'

// Cada página se descarga recién cuando se visita su ruta
const Inicio = lazy(() => import('../pages/Inicio.jsx'))
const Libros = lazy(() => import('../pages/Libros.jsx'))
// Libro y Usuarios incluyen Apollo: se descarga junto con la página, solo al usar GraphQL
const Libro = lazy(() => import('../pages/Libro.jsx'))
const Usuarios = lazy(() => import('../pages/Usuarios.jsx'))
const NoEncontrado = lazy(() => import('../pages/NoEncontrado.jsx'))

function AppRoutes() {
  return (
    <Routes>
      <Route element={<Layout />}>
        <Route index element={<Inicio />} />
        <Route path="libros" element={<Libros />} />
        <Route path="libros/:id" element={<Libro />} />
        <Route path="usuarios" element={<Usuarios />} />
        <Route path="*" element={<NoEncontrado />} />
      </Route>
    </Routes>
  )
}

export default AppRoutes
