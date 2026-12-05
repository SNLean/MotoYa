import { describe, expect, it } from '@jest/globals';

import {
  hayErrores,
  normalizarPatente,
  validarAnio,
  validarDatosPersonales,
  validarDni,
  validarMoto,
  validarNombre,
  validarPatente,
  validarPrecio,
} from '@/lib/validacion';

describe('validarDni', () => {
  it.each(['35123456', '35.123.456', '7123456', ' 40 123 456 '])('acepta %p', (dni) => {
    expect(validarDni(dni)).toBeNull();
  });

  it('pide el DNI si está vacío', () => {
    expect(validarDni('')).toBe('Ingresá tu DNI.');
  });

  it.each(['123456', '123456789'])('rechaza %p por la cantidad de números', (dni) => {
    expect(validarDni(dni)).toBe('El DNI tiene 7 u 8 números.');
  });

  it('rechaza letras', () => {
    expect(validarDni('35A23456')).toBe('Usá solo números.');
  });
});

describe('validarPatente', () => {
  it.each(['A123BCD', 'a 123 bcd', 'A-123-BCD', '123ABC', '123 abc'])('acepta %p', (patente) => {
    expect(validarPatente(patente)).toBeNull();
  });

  it.each(['AB123CD', 'ABC123', '12ABC', 'A12BCD'])('rechaza %p', (patente) => {
    expect(validarPatente(patente)).toBe('Formato inválido. Ej.: A123BCD o 123ABC.');
  });

  it('normaliza a mayúsculas y sin separadores', () => {
    expect(normalizarPatente(' a-123 bcd ')).toBe('A123BCD');
  });
});

describe('validarAnio', () => {
  it('acepta años entre 1950 y el año que viene', () => {
    expect(validarAnio('1950', 2026)).toBeNull();
    expect(validarAnio('2027', 2026)).toBeNull();
  });

  it('rechaza años fuera de rango', () => {
    expect(validarAnio('1949', 2026)).toBe('Tiene que estar entre 1950 y 2027.');
    expect(validarAnio('2028', 2026)).toBe('Tiene que estar entre 1950 y 2027.');
  });

  it('pide 4 números', () => {
    expect(validarAnio('21', 2026)).toBe('Usá 4 números, por ejemplo 2021.');
  });
});

describe('validarNombre', () => {
  it.each(['Lucía', 'María José', "O'Connor", 'Pérez-Núñez', 'Müller'])('acepta %p', (nombre) => {
    expect(validarNombre(nombre, 'nombre')).toBeNull();
  });

  it('rechaza números', () => {
    expect(validarNombre('Lu1s', 'nombre')).toBe('Usá solo letras.');
  });

  it('usa el mensaje del campo cuando está vacío', () => {
    expect(validarNombre('  ', 'apellido')).toBe('Ingresá tu apellido.');
  });
});

describe('validarPrecio', () => {
  it('acepta números con puntos de miles', () => {
    expect(validarPrecio('1.850.000')).toBeNull();
  });

  it('rechaza cero, vacío y centavos', () => {
    expect(validarPrecio('0')).toBe('El precio tiene que ser mayor a 0.');
    expect(validarPrecio('')).toBe('Ingresá un precio.');
    expect(validarPrecio('1500,50')).toBe('Usá solo números, sin centavos.');
  });
});

describe('formularios completos', () => {
  it('no devuelve errores con datos válidos', () => {
    expect(
      validarDatosPersonales({ nombre: 'Lucía', apellido: 'Fernández', dni: '35123456' }),
    ).toEqual({});
    expect(
      validarMoto({ marca: 'Honda', modelo: 'XR 150L', anio: '2021', patente: 'A123BCD' }, 2026),
    ).toEqual({});
  });

  it('devuelve un error por cada campo inválido', () => {
    const errores = validarMoto({ marca: '', modelo: 'XR', anio: '20', patente: 'X' }, 2026);
    expect(Object.keys(errores).sort()).toEqual(['anio', 'marca', 'patente']);
    expect(hayErrores(errores)).toBe(true);
  });
});
