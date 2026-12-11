// Libro abierto, el mismo dibujo del favicon. Es decorativo: el nombre del sitio va al lado.
// Toma el color del texto (currentColor) para adaptarse al tema
function IconoLibro({ className }) {
  return (
    <svg viewBox="0 0 64 64" aria-hidden="true" focusable="false" className={className}>
      <g fill="none" stroke="currentColor" strokeLinecap="round" strokeLinejoin="round">
        <path
          d="M32 20 C 26 15, 17 14, 10 16 V 47 C 17 45, 26 46, 32 51 C 38 46, 47 45, 54 47 V 16 C 47 14, 38 15, 32 20 Z"
          strokeWidth="3.5"
        />
        <path d="M32 20 V 51" strokeWidth="3" />
        <path
          d="M16 24 C 20 23.5, 24 24, 27 25.5 M16 31 C 20 30.5, 24 31, 27 32.5 M16 38 C 20 37.5, 24 38, 27 39.5 M48 24 C 44 23.5, 40 24, 37 25.5 M48 31 C 44 30.5, 40 31, 37 32.5"
          strokeWidth="2.5"
        />
      </g>
    </svg>
  )
}

export default IconoLibro
