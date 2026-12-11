// Apariencia de los botones: la usan Boton y los enlaces con aspecto de botón,
// para que ambos se vean siempre iguales. El hover usa not-disabled: (y no enabled:)
// porque un enlace nunca coincide con :enabled, pero tampoco está deshabilitado
const clasesBaseBoton =
  'inline-block cursor-pointer rounded-lg border text-center font-semibold no-underline disabled:cursor-not-allowed disabled:opacity-60'

const clasesVarianteBoton = {
  primario:
    'border-primario bg-primario text-sobre-primario not-disabled:hover:border-primario-oscuro not-disabled:hover:bg-primario-oscuro',
  secundario:
    'border-primario bg-superficie text-primario not-disabled:hover:bg-fondo not-disabled:hover:text-primario-oscuro',
  // Para usar sobre el fondo primario del encabezado
  encabezado:
    'border-sobre-primario bg-transparent text-sobre-primario not-disabled:hover:bg-primario-oscuro aria-pressed:bg-primario-oscuro focus-visible:outline-sobre-primario',
}

const clasesTamanoBoton = {
  normal: 'px-4.5 py-2.5',
  compacto: 'px-3 py-1',
}

export function clasesBoton(variante = 'primario', tamano = 'normal') {
  return [clasesBaseBoton, clasesVarianteBoton[variante], clasesTamanoBoton[tamano]].join(' ')
}

// Enlace (Link) con el aspecto del botón primario
export const clasesEnlaceBoton = clasesBoton('primario')

// Contenedor de ancho máximo común al encabezado, al contenido y al pie: aprovecha pantallas
// anchas (hasta 80rem) sin que las tablas y las tarjetas se estiren de borde a borde
export const clasesContenedor = 'mx-auto w-full max-w-7xl px-4 md:px-6'

// Tablas de préstamos: la tabla se desplaza hacia el lado en pantallas angostas en lugar de
// desbordar la página
export const clasesContenedorTabla = 'overflow-x-auto rounded-xl border border-borde bg-superficie'
export const clasesTabla = 'w-full min-w-[36rem] border-collapse text-left text-sm'
export const clasesCeldaEncabezado = 'border-b border-borde px-4 py-2.5 font-semibold text-texto-suave'
export const clasesCelda = 'border-b border-borde px-4 py-2.5 align-top text-texto'

// Etiqueta pequeña con borde (estado de un préstamo, sin copias disponibles)
export const clasesEtiqueta = 'inline-block rounded-full border px-2.5 py-0.5 text-xs font-semibold'
