import { formatearCantidad, formatearFecha } from './formato.js'

describe('formatearFecha', () => {
  it('muestra la fecha AAAA-MM-DD en español, sin correrla por la zona horaria', () => {
    expect(formatearFecha('2026-12-15')).toBe('mar, 15 dic 2026')
    expect(formatearFecha('2027-01-01')).toBe('vie, 1 ene 2027')
  })
})

describe('formatearCantidad', () => {
  it('usa el singular solo con 1', () => {
    expect(formatearCantidad(0, 'copia', 'copias')).toBe('0 copias')
    expect(formatearCantidad(1, 'copia', 'copias')).toBe('1 copia')
    expect(formatearCantidad(3, 'libro', 'libros')).toBe('3 libros')
  })
})
