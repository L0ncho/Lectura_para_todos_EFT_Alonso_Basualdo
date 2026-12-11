import { resumenUsuarios, textoCantidadLibros } from './biblioteca.js'

describe('textoCantidadLibros', () => {
  it('con menos libros que el total indica cuántos se muestran', () => {
    expect(textoCantidadLibros(10, 13)).toBe('Mostrando 10 de 13 libros')
  })

  it('con todos los libros indica solo el total', () => {
    expect(textoCantidadLibros(7, 7)).toBe('7 libros')
    expect(textoCantidadLibros(1, 1)).toBe('1 libro')
    expect(textoCantidadLibros(0, 0)).toBe('0 libros')
  })
})

describe('resumenUsuarios', () => {
  const HOY = '2026-12-10'

  it('cuenta usuarios, préstamos y vencidos (el día de la devolución sigue vigente)', () => {
    const usuarios = [
      { prestamos: [{ fechaDevolucion: '2026-12-09' }, { fechaDevolucion: HOY }] },
      { prestamos: [{ fechaDevolucion: '2026-12-24' }] },
      { prestamos: [] },
    ]
    expect(resumenUsuarios(usuarios, HOY)).toEqual({ usuarios: 3, prestamos: 3, vencidos: 1 })
  })

  it('sin usuarios todo es cero', () => {
    expect(resumenUsuarios([], HOY)).toEqual({ usuarios: 0, prestamos: 0, vencidos: 0 })
  })
})
