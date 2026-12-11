import { fechaIso, sumarDias } from './fechas.js'

describe('fechas', () => {
  it('fechaIso entrega la fecha local con ceros a la izquierda', () => {
    expect(fechaIso(new Date(2026, 0, 5, 12))).toBe('2026-01-05')
    expect(fechaIso(new Date(2026, 11, 10, 23, 59).getTime())).toBe('2026-12-10')
  })

  it.each([
    ['2026-12-10', 4, '2026-12-14'],
    ['2026-12-10', -12, '2026-11-28'],
    ['2026-12-25', 14, '2027-01-08'],
    ['2028-02-28', 1, '2028-02-29'],
    ['2026-03-01', -1, '2026-02-28'],
    ['2026-12-10', 0, '2026-12-10'],
  ])('%s + %i días = %s', (fecha, dias, esperado) => {
    expect(sumarDias(fecha, dias)).toBe(esperado)
  })

  it('las fechas en texto se comparan en orden cronológico', () => {
    expect('2026-11-28' < '2026-12-01').toBe(true)
    expect('2027-01-08' > '2026-12-31').toBe(true)
  })
})
