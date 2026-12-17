import { expect, it } from '@jest/globals';
import { formatoNacimiento, nacimientoISO, validarNacimiento } from '../nacimiento';

it('usa la medianoche argentina del cumpleaños 18', () => {
  expect(validarNacimiento('13/12/2008', new Date('2026-12-13T02:59:59Z'))).toMatch(/18/);
  expect(validarNacimiento('13/12/2008', new Date('2026-12-13T03:00:00Z'))).toBeUndefined();
});

it('descarta fechas incompletas, imposibles o futuras', () => {
  for (const fecha of ['', '10/10/20', '31/04/1990', '29/02/2001', '01/01/3000']) {
    expect(validarNacimiento(fecha)).toBeTruthy();
  }
  expect(nacimientoISO(formatoNacimiento('29022000'))).toBe('2000-02-29');
  expect(validarNacimiento('29/02/2000')).toBeUndefined();
});
