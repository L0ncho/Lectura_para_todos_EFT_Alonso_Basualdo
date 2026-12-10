import { http, HttpResponse } from 'msw'
import { BASE_URL } from '../config/entorno.js'

// Base de la API simulada: cuelga de la base del sitio ("/" en desarrollo y en las pruebas, la
// subcarpeta del repositorio en GitHub Pages)
export const API = `${BASE_URL}api`

const GENEROS = [
  { id: 'fantasia', nombre: 'Fantasía' },
  { id: 'novela', nombre: 'Novela' },
  { id: 'poesia', nombre: 'Poesía' },
]

export const handlers = [http.get(`${API}/generos`, () => HttpResponse.json(GENEROS))]
