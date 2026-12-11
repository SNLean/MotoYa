import { describe, expect, it } from '@jest/globals';

import {
  crearTurnos,
  ErrorDeRuta,
  motivoDeRespuesta,
  nombreDelProveedor,
  pedirRuta,
} from '@/lib/ruta';

describe('ruta', () => {
  it('nombra a quién calculó la ruta; sin el dato, es Stadia', () => {
    expect(nombreDelProveedor({ proveedor: 'propio' })).toBe('MotoYa');
    expect(nombreDelProveedor({ proveedor: 'stadia' })).toBe('Stadia Maps');
    expect(nombreDelProveedor({})).toBe('Stadia Maps');
  });

  it('usa el código que manda la función', () => {
    expect(motivoDeRespuesta(404, { error: 'sin-ruta' })).toBe('sin-ruta');
    expect(motivoDeRespuesta(503, { error: 'sin-clave' })).toBe('sin-configurar');
    expect(motivoDeRespuesta(429, { error: 'tope' })).toBe('tope');
    expect(motivoDeRespuesta(401, { error: 'sin-sesion' })).toBe('sin-sesion');
    expect(motivoDeRespuesta(502, { error: 'google' })).toBe('red');
  });

  it('sin código de la función, se guía por el estado', () => {
    // La plataforma rechaza el token antes de llegar a la función.
    expect(motivoDeRespuesta(401, { msg: 'Invalid JWT' })).toBe('sin-sesion');
    // La función no está publicada: no es que no haya camino.
    expect(motivoDeRespuesta(404, { code: 'NOT_FOUND' })).toBe('sin-configurar');
    expect(motivoDeRespuesta(500, null)).toBe('red');
    expect(motivoDeRespuesta(400, 'texto')).toBe('red');
  });

  it('en modo de prueba no manda nada y avisa que va en línea recta', async () => {
    const tramos = {
      origen: { latitude: 1, longitude: 1 },
      intermedias: [],
      destino: { latitude: 2, longitude: 2 },
    };
    await expect(pedirRuta(tramos)).rejects.toEqual(new ErrorDeRuta('sin-servidor'));
    await expect(pedirRuta(tramos)).rejects.toHaveProperty('motivo', 'sin-servidor');
  });

  it('solo vale la respuesta del último pedido', () => {
    const turnos = crearTurnos();
    const primero = turnos.nuevo();
    expect(turnos.esElUltimo(primero)).toBe(true);
    // Llega tu ubicación y sale otro pedido antes de que vuelva el primero.
    const segundo = turnos.nuevo();
    expect(turnos.esElUltimo(primero)).toBe(false);
    expect(turnos.esElUltimo(segundo)).toBe(true);
  });
});
