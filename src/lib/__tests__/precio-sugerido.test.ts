import { describe, expect, it } from '@jest/globals';

import type { Coordenada, Tramos } from '@/lib/paradas';
import { hayPrecioSugerido, MENSAJES_DE_PRECIO, sugerirPrecio } from '@/lib/precio-sugerido';
import { ErrorDeRuta, type Ruta } from '@/lib/ruta';

const obelisco = { latitude: -34.6037, longitude: -58.3816 };
const constitucion = { latitude: -34.6276, longitude: -58.381 };

/** Un buscador que conoce solo estas direcciones. */
const buscador = (conocidas: Record<string, Coordenada>) => async (texto: string) =>
  conocidas[texto] ?? null;

const ruta: Ruta = {
  puntos: [obelisco, constitucion],
  distanciaMetros: 3100,
  duracionSegundos: 600,
  proveedor: 'stadia',
  precioSugerido: 4500,
};

describe('sugerirPrecio', () => {
  it('busca las dos direcciones, pide la ruta y usa el precio del servidor', async () => {
    const pedidos: Tramos[] = [];
    const sugerido = await sugerirPrecio('Obelisco', 'Constitución', {
      buscar: buscador({ Obelisco: obelisco, Constitución: constitucion }),
      trazar: async (tramos) => {
        pedidos.push(tramos);
        return ruta;
      },
    });
    expect(sugerido).toEqual({ precio: 4500, distanciaMetros: 3100, duracionSegundos: 600 });
    expect(pedidos).toEqual([{ origen: obelisco, intermedias: [], destino: constitucion }]);
  });

  it('dice cuál de las dos direcciones no encontró, sin pedir la ruta', async () => {
    let trazadas = 0;
    const trazar = async () => {
      trazadas++;
      return ruta;
    };
    await expect(
      sugerirPrecio('Ningún lugar', 'Constitución', {
        buscar: buscador({ Constitución: constitucion }),
        trazar,
      }),
    ).rejects.toThrow(MENSAJES_DE_PRECIO.origen);
    await expect(
      sugerirPrecio('Obelisco', 'Ningún lugar', {
        buscar: buscador({ Obelisco: obelisco }),
        trazar,
      }),
    ).rejects.toThrow(MENSAJES_DE_PRECIO.destino);
    expect(trazadas).toBe(0);
  });

  it('si el buscador falla, pide revisar la conexión', async () => {
    const buscar = async () => {
      throw new Error('sin red');
    };
    await expect(sugerirPrecio('Obelisco', 'Constitución', { buscar })).rejects.toThrow(
      MENSAJES_DE_PRECIO.buscador,
    );
  });

  it('deja pasar el mensaje de la ruta cuando no hay camino', async () => {
    await expect(
      sugerirPrecio('Obelisco', 'Constitución', {
        buscar: buscador({ Obelisco: obelisco, Constitución: constitucion }),
        trazar: async () => {
          throw new ErrorDeRuta('sin-ruta');
        },
      }),
    ).rejects.toEqual(new ErrorDeRuta('sin-ruta'));
  });

  it('con una función publicada antes de la cotización, avisa que falta configurarla', async () => {
    const { precioSugerido: _sinPrecio, ...rutaVieja } = ruta;
    await expect(
      sugerirPrecio('Obelisco', 'Constitución', {
        buscar: buscador({ Obelisco: obelisco, Constitución: constitucion }),
        trazar: async () => rutaVieja,
      }),
    ).rejects.toThrow(MENSAJES_DE_PRECIO.sinPrecio);
  });

  it('en modo de prueba no se ofrece', () => {
    expect(hayPrecioSugerido).toBe(false);
  });
});
