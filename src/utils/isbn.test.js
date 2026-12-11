import { digitoVerificadorIsbn13, esIsbn13Valido, formatearIsbn } from './isbn.js'

describe('isbn', () => {
  it.each([
    // Ejemplo clásico de ISBN-13 (978-0-306-40615-7), para comprobar el cálculo con un valor conocido
    ['978030640615', 7],
    // 9·1 + 7·3 + 8·1 = 38: faltan 2 para llegar a 40
    ['978000000000', 2],
    // 9·1 + 7·3 + 9·1 + 1·3 = 42: faltan 8 para llegar a 50
    ['979000000001', 8],
  ])('el verificador de %s es %i', (primeros12, esperado) => {
    expect(digitoVerificadorIsbn13(primeros12)).toBe(esperado)
  })

  it('el verificador es 0 cuando la suma ya es múltiplo de 10', () => {
    // 9·1 + 7·3 + 8·1 + 4·3 = 50
    expect(digitoVerificadorIsbn13('978000000004')).toBe(0)
  })

  it.each(['9780306406157', '9789569990014'])('%s es válido', (isbn) => {
    expect(esIsbn13Valido(isbn)).toBe(true)
  })

  it.each([
    ['verificador incorrecto', '9780306406158'],
    ['prefijo distinto de 978 o 979', '9770306406157'],
    ['menos de 13 dígitos', '978030640615'],
    ['con guiones', '978-0-306-40615-7'],
    ['con letras', '978030640615X'],
    ['un número en vez de texto', 9780306406157],
    ['vacío', ''],
    ['null', null],
  ])('no es válido: %s', (_caso, isbn) => {
    expect(esIsbn13Valido(isbn)).toBe(false)
  })

  it('formatea el ISBN con guiones para leerlo', () => {
    expect(formatearIsbn('9789569990014')).toBe('978-956-9990-01-4')
  })
})
