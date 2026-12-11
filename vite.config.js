import { copyFileSync } from 'node:fs'
import { resolve } from 'node:path'
import tailwindcss from '@tailwindcss/vite'
import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'
import istanbul from 'vite-plugin-istanbul'
import { SCRIPT_TEMA_INICIAL } from './src/utils/tema.js'

// Subcarpeta del sitio publicado en GitHub Pages (el nombre del repositorio, con sus mayúsculas)
const BASE_PUBLICADA = '/Lectura_para_todos_EFT_Alonso_Basualdo/'

// Modo del build que usan las pruebas E2E (npm run build:e2e): instrumenta el código para medir la
// cobertura y lo deja en una carpeta propia, así el build publicado (dist) nunca lleva instrumentación
const MODO_E2E = 'e2e'

// GitHub Pages responde con 404.html al recargar una ruta interna:
// se copia index.html para que la SPA cargue y React Router resuelva la ruta
function copiarIndexComo404() {
  let carpetaSalida

  return {
    name: 'copiar-index-como-404',
    apply: 'build',
    configResolved(config) {
      carpetaSalida = resolve(config.root, config.build.outDir)
    },
    closeBundle() {
      copyFileSync(resolve(carpetaSalida, 'index.html'), resolve(carpetaSalida, '404.html'))
    },
  }
}

// Inserta en el <head> el script que aplica el tema antes del primer pintado. Su clave y sus
// valores salen de src/utils/tema.js, la misma fuente que usa la aplicación. Corre en desarrollo
// y al compilar
function scriptTemaInicial() {
  return {
    name: 'script-tema-inicial',
    transformIndexHtml() {
      return [{ tag: 'script', children: SCRIPT_TEMA_INICIAL, injectTo: 'head' }]
    },
  }
}

// Instrumentación de Istanbul: agrega contadores a cada línea, función y rama del código de src/.
// Al recorrer el sitio, Cypress lee esos contadores (window.__coverage__) y arma el reporte
function instrumentarCobertura() {
  return istanbul({
    include: 'src/**',
    exclude: ['node_modules', 'src/test/**', 'src/**/*.test.{js,jsx}'],
    extension: ['.js', '.jsx'],
    // Por defecto el plugin solo instrumenta el servidor de desarrollo
    forceBuildInstrument: true,
  })
}

// https://vite.dev/config/
export default defineConfig(({ command, mode, isPreview }) => {
  const esE2e = mode === MODO_E2E

  return {
    // El sitio publicado vive en la subcarpeta del repositorio; en desarrollo se usa la raíz.
    // vite preview también corre con command "serve": sin isPreview serviría el build en la raíz,
    // aunque la compilación apunta a la subcarpeta, y no reproduciría GitHub Pages
    base: command === 'build' || isPreview ? BASE_PUBLICADA : '/',
    plugins: [
      react(),
      tailwindcss(),
      copiarIndexComo404(),
      scriptTemaInicial(),
      ...(esE2e ? [instrumentarCobertura()] : []),
    ],
    build: {
      outDir: esE2e ? 'dist-e2e' : 'dist',
      // Los mapas de fuente permiten que el reporte E2E apunte a los archivos originales de src/
      sourcemap: esE2e,
      // graphql se divide en dos archivos:
      // - graphql-lenguaje (analizador y utilidades de lenguaje): lo usan de forma estática MSW (para
      //   reconocer las operaciones) y Apollo, así que siempre se descarga al iniciar el mock.
      // - graphql (esquema, validación y ejecución): solo lo usa el mock para responder, y lo carga
      //   de forma diferida con la primera consulta GraphQL (mocks/handlers.js).
      rolldownOptions: {
        output: {
          codeSplitting: {
            groups: [
              {
                name: 'graphql-lenguaje',
                test: /[\\/]node_modules[\\/]graphql[\\/](language|jsutils|error|polyfills)[\\/]/,
                priority: 2,
              },
              { name: 'graphql', test: /[\\/]node_modules[\\/]graphql[\\/]/, priority: 1 },
            ],
          },
        },
      },
    },
  }
})
