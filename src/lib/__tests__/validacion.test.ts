import { describe, expect, it } from '@jest/globals';

import {
  hayErrores,
  normalizarEmail,
  normalizarNombreCompleto,
  normalizarTelefono,
  normalizarPatente,
  quitarErroresEditados,
  validarAnio,
  validarContrasena,
  validarContrasenaNueva,
  validarCuenta,
  validarDatosPersonales,
  validarDni,
  validarEmail,
  validarIngreso,
  validarMoto,
  validarNombreCompleto,
  validarPatente,
  validarPrecio,
  validarTelefono,
  validarTieneMoto,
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

describe('validarNombreCompleto', () => {
  it.each([
    'Lucía Fernández',
    'María José Pérez',
    "Ana O'Connor",
    'Juan Pérez-Núñez',
    ' Hans  Müller ',
  ])('acepta %p', (nombre) => {
    expect(validarNombreCompleto(nombre)).toBeNull();
  });

  it('pide nombre y apellido', () => {
    expect(validarNombreCompleto('  ')).toBe('Ingresá tu nombre y apellido.');
    expect(validarNombreCompleto('Lucía')).toBe('Ingresá nombre y apellido. Ej.: Lucía Fernández.');
  });

  it('rechaza números', () => {
    expect(validarNombreCompleto('Lu1s Paz')).toBe('Usá solo letras.');
  });

  it('saca los espacios de más', () => {
    expect(normalizarNombreCompleto('  Lucía   Fernández ')).toBe('Lucía Fernández');
  });
});

describe('validarEmail', () => {
  it.each(['lucia@gmail.com', ' Lucia.F@Hotmail.com.ar '])('acepta %p', (email) => {
    expect(validarEmail(email)).toBeNull();
  });

  it.each(['lucia', 'lucia@', 'lucia@gmail', 'lu cia@gmail.com'])('rechaza %p', (email) => {
    expect(validarEmail(email)).toBe('Revisá el mail. Ej.: lucia@gmail.com.');
  });

  it('lo guarda en minúsculas y sin espacios', () => {
    expect(normalizarEmail(' Lucia@Gmail.com ')).toBe('lucia@gmail.com');
  });
});

describe('teléfono', () => {
  it.each([
    ['11 2345-6789', '1123456789'],
    ['+54 9 11 2345-6789', '1123456789'],
    ['011 2345 6789', '1123456789'],
    ['011 15 2345-6789', '1123456789'],
    ['(0351) 123-4567', '3511234567'],
    ['+54 9 351 123 4567', '3511234567'],
  ])('normaliza %p', (entrada, esperado) => {
    expect(normalizarTelefono(entrada)).toBe(esperado);
    expect(validarTelefono(entrada)).toBeNull();
  });

  it('pide el código de área sin 15', () => {
    const mensaje = 'Ingresá código de área y número, sin 0 ni 15. Ej.: 11 2345 6789.';
    expect(validarTelefono('2345-6789')).toBe(mensaje);
    expect(validarTelefono('351 15 123 4567')).toBe(mensaje);
  });

  it('rechaza letras y vacío', () => {
    expect(validarTelefono('11 2345 abcd')).toBe('Usá solo números.');
    expect(validarTelefono('')).toBe('Ingresá tu teléfono.');
  });
});

describe('contraseña', () => {
  it('acepta letras y números desde 8 caracteres', () => {
    expect(validarContrasena('moto2026')).toBeNull();
  });

  it('rechaza contraseñas cortas o sin números', () => {
    expect(validarContrasena('moto1')).toBe('Tiene que tener al menos 8 caracteres.');
    expect(validarContrasena('motomoto')).toBe('Usá letras y números.');
    expect(validarContrasena('')).toBe('Ingresá una contraseña.');
  });

  it('avisa si las contraseñas no coinciden', () => {
    expect(
      validarCuenta({ email: 'ana@gmail.com', contrasena: 'moto2026', repetir: 'moto2025' }),
    ).toEqual({ repetir: 'Las contraseñas no coinciden.' });
  });

  it('la contraseña nueva sigue las mismas reglas que al crear la cuenta', () => {
    expect(validarContrasenaNueva({ contrasena: 'moto2027', repetir: 'moto2027' })).toEqual({});
    expect(validarContrasenaNueva({ contrasena: 'moto', repetir: '' })).toEqual({
      contrasena: 'Tiene que tener al menos 8 caracteres.',
      repetir: 'Repetí la contraseña.',
    });
    expect(validarContrasenaNueva({ contrasena: 'moto2027', repetir: 'moto2026' })).toEqual({
      repetir: 'Las contraseñas no coinciden.',
    });
    const larga = `a1${'x'.repeat(71)}`;
    expect(validarContrasenaNueva({ contrasena: larga, repetir: larga })).toEqual({
      contrasena: 'Tiene que tener como máximo 72 caracteres.',
    });
  });

  it('al ingresar solo pide que estén mail y contraseña', () => {
    expect(validarIngreso({ email: 'ana@gmail.com', contrasena: 'x' })).toEqual({});
    expect(validarIngreso({ email: '', contrasena: '' })).toEqual({
      email: 'Ingresá tu mail.',
      contrasena: 'Ingresá tu contraseña.',
    });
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
      validarDatosPersonales({
        nombreCompleto: 'Lucía Fernández',
        dni: '35123456',
        telefono: '11 2345 6789',
      }),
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

describe('validarTieneMoto', () => {
  it('pide elegir una respuesta', () => {
    expect(validarTieneMoto(null)).toBe('Elegí si tenés moto o todavía no.');
    expect(validarTieneMoto(true)).toBeNull();
    expect(validarTieneMoto(false)).toBeNull();
  });
});

describe('quitarErroresEditados', () => {
  const antes = { nombreCompleto: '', dni: '123', telefono: '' };
  const errores = {
    nombreCompleto: 'Ingresá tu nombre y apellido.',
    dni: 'El DNI tiene 7 u 8 números.',
    telefono: 'Ingresá tu teléfono.',
  };

  it('saca solo el error del campo que cambió', () => {
    const despues = { ...antes, dni: '1234' };
    expect(quitarErroresEditados(errores, antes, despues)).toEqual({
      nombreCompleto: 'Ingresá tu nombre y apellido.',
      telefono: 'Ingresá tu teléfono.',
    });
  });

  it('no toca los errores si no cambió nada y no modifica el original', () => {
    expect(quitarErroresEditados(errores, antes, { ...antes })).toEqual(errores);
    quitarErroresEditados(errores, antes, { ...antes, dni: '' });
    expect(errores.dni).toBe('El DNI tiene 7 u 8 números.');
  });
});
