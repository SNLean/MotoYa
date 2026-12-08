import { afterEach, beforeEach, describe, expect, it, jest } from '@jest/globals';

import {
  decodificarLinea,
  esSinCamino,
  leerPedido,
  leerRespuestaDeStadia,
  MAX_INTERMEDIAS,
  pedidoParaStadia,
  pedirAStadia,
  TIEMPO_LIMITE_MS,
  type Punto,
  URL_DE_STADIA,
} from '../ruta';

const punto = (latitude: number, longitude: number) => ({ latitude, longitude });

describe('calcular-ruta', () => {
  describe('leerPedido', () => {
    it('acepta origen, paradas intermedias y destino', () => {
      const pedido = {
        origen: punto(-31.4, -64.2),
        intermedias: [punto(-31.5, -64.3)],
        destino: punto(-31.6, -64.4),
      };
      expect(leerPedido(pedido)).toEqual(pedido);
    });

    it('copia solo las coordenadas', () => {
      const pedido = {
        origen: { ...punto(1, 1), nombre: 'Casa de Lucía' },
        intermedias: [],
        destino: punto(2, 2),
        dni: '35123456',
      };
      expect(leerPedido(pedido)).toEqual({
        origen: punto(1, 1),
        intermedias: [],
        destino: punto(2, 2),
      });
    });

    it('rechaza lo que no es un pedido', () => {
      expect(leerPedido(null)).toBeNull();
      expect(leerPedido('hola')).toBeNull();
      expect(leerPedido({ origen: punto(1, 1), destino: punto(2, 2) })).toBeNull();
      expect(
        leerPedido({
          origen: punto(1, 1),
          intermedias: [],
          destino: { latitude: '2', longitude: 2 },
        }),
      ).toBeNull();
    });

    it('rechaza coordenadas fuera del planeta', () => {
      expect(
        leerPedido({ origen: punto(91, 0), intermedias: [], destino: punto(0, 0) }),
      ).toBeNull();
      expect(
        leerPedido({ origen: punto(0, 0), intermedias: [], destino: punto(0, 181) }),
      ).toBeNull();
      expect(
        leerPedido({ origen: punto(0, 0), intermedias: [punto(NaN, 0)], destino: punto(0, 0) }),
      ).toBeNull();
    });

    it(`no acepta más de ${MAX_INTERMEDIAS} paradas en el medio`, () => {
      const intermedias = Array.from({ length: MAX_INTERMEDIAS + 1 }, () => punto(0, 0));
      expect(leerPedido({ origen: punto(1, 1), intermedias, destino: punto(2, 2) })).toBeNull();
    });
  });

  it('pide a Stadia una ruta para moto, en kilómetros y sin indicaciones', () => {
    const cuerpo = pedidoParaStadia({
      origen: punto(1, 1),
      intermedias: [punto(2, 2)],
      destino: punto(3, 3),
    });
    expect(cuerpo).toEqual({
      locations: [
        { lat: 1, lon: 1, type: 'break' },
        { lat: 2, lon: 2, type: 'break' },
        { lat: 3, lon: 3, type: 'break' },
      ],
      costing: 'motorcycle',
      units: 'kilometers',
      directions_type: 'none',
    });
  });

  it('decodifica la línea de Valhalla con 6 decimales', () => {
    const puntos = decodificarLinea('_p~iF~ps|U_ulLnnqC_mqNvxq`@');
    const esperados = [punto(3.85, -12.02), punto(4.07, -12.095), punto(4.3252, -12.6453)];
    expect(puntos).toHaveLength(esperados.length);
    puntos.forEach((p, i) => {
      expect(p.latitude).toBeCloseTo(esperados[i].latitude, 6);
      expect(p.longitude).toBeCloseTo(esperados[i].longitude, 6);
    });
  });

  describe('leerRespuestaDeStadia', () => {
    const A = punto(-31.4, -64.2);
    const B = punto(-31.45, -64.25);
    const C = punto(-31.5, -64.3);
    const viaje = (legs: Punto[][], summary: unknown = { length: 1, time: 60 }) => ({
      trip: { legs: legs.map((puntos) => ({ shape: codificarLinea(puntos) })), summary },
    });

    it('junta los tramos en una sola línea, sin repetir el punto de unión', () => {
      const ruta = leerRespuestaDeStadia(
        viaje([
          [A, B],
          [B, C],
        ]),
      );
      expect(ruta?.puntos).toEqual([A, B, C]);
    });

    it('lee la distancia en metros y la duración en segundos', () => {
      const ruta = leerRespuestaDeStadia(viaje([[A, B]], { length: 12.3456, time: 1520.4 }));
      expect(ruta).toMatchObject({ distanciaMetros: 12346, duracionSegundos: 1520 });
    });

    it('da null sin viaje o con menos de dos puntos', () => {
      expect(leerRespuestaDeStadia({})).toBeNull();
      expect(leerRespuestaDeStadia(null)).toBeNull();
      expect(leerRespuestaDeStadia({ trip: { legs: [] } })).toBeNull();
      expect(leerRespuestaDeStadia(viaje([[A]]))).toBeNull();
    });
  });

  it('reconoce cuando no hay camino', () => {
    for (const codigo of [154, 170, 171, 441, 442]) {
      expect(esSinCamino({ error_code: codigo })).toBe(true);
    }
    expect(esSinCamino({ error_code: 100 })).toBe(false);
    expect(esSinCamino(null)).toBe(false);
    expect(esSinCamino('texto')).toBe(false);
  });
});

/** Polilínea codificada con 6 decimales, para armar respuestas de prueba. */
function codificarLinea(puntos: Punto[]): string {
  let texto = '';
  let anterior = [0, 0];
  for (const { latitude, longitude } of puntos) {
    const actual = [Math.round(latitude * 1e6), Math.round(longitude * 1e6)];
    for (const i of [0, 1]) {
      let valor = actual[i] - anterior[i];
      valor = valor < 0 ? ~(valor << 1) : valor << 1;
      while (valor >= 0x20) {
        texto += String.fromCharCode((0x20 | (valor & 0x1f)) + 63);
        valor >>= 5;
      }
      texto += String.fromCharCode(valor + 63);
    }
    anterior = actual;
  }
  return texto;
}

describe('pedirAStadia', () => {
  const tramos = { origen: punto(-31.4, -64.2), intermedias: [], destino: punto(-31.5, -64.3) };

  /** Una respuesta como la de `fetch`, con el cuerpo que se le pase. */
  const contestar = (estado: number, leer: () => Promise<unknown>) =>
    ({ ok: estado >= 200 && estado < 300, status: estado, json: leer }) as unknown as Response;

  /** Una promesa que no termina hasta que se corta el pedido. */
  const hastaElCorte = <T>(opciones: RequestInit | undefined, alCortar: () => void) =>
    new Promise<T>((_resolver, rechazar) => {
      opciones?.signal?.addEventListener('abort', () => {
        alCortar();
        rechazar(new DOMException('Tiempo agotado', 'AbortError'));
      });
    });

  beforeEach(() => {
    jest.useFakeTimers();
  });

  afterEach(() => {
    jest.useRealTimers();
  });

  it('manda el pedido de ruta en moto con la clave en el encabezado y lee la respuesta', async () => {
    const pedidos: [string, RequestInit][] = [];
    const buscar = async (url: string | URL | Request, opciones?: RequestInit) => {
      pedidos.push([String(url), opciones ?? {}]);
      return contestar(200, async () => ({ trip: { legs: [] } }));
    };
    await expect(pedirAStadia(tramos, 'clave-de-prueba', buscar)).resolves.toEqual({
      ok: true,
      estado: 200,
      cuerpo: { trip: { legs: [] } },
    });
    expect(pedidos).toHaveLength(1);
    const [url, opciones] = pedidos[0];
    expect(url).toBe(URL_DE_STADIA);
    expect(opciones.method).toBe('POST');
    expect(opciones.headers).toMatchObject({ Authorization: 'Stadia-Auth clave-de-prueba' });
    expect(JSON.parse(String(opciones.body))).toEqual(pedidoParaStadia(tramos));
    // Contestó a tiempo: no queda esperando el tiempo límite.
    expect(jest.getTimerCount()).toBe(0);
  });

  it('un error que no es JSON igual devuelve el estado', async () => {
    const buscar = async () =>
      contestar(500, async () => {
        throw new SyntaxError('no es JSON');
      });
    await expect(pedirAStadia(tramos, 'clave-de-prueba', buscar)).resolves.toEqual({
      ok: false,
      estado: 500,
      cuerpo: null,
    });
  });

  it('sin conexión devuelve null', async () => {
    const buscar = async () => {
      throw new TypeError('sin red');
    };
    await expect(pedirAStadia(tramos, 'clave-de-prueba', buscar)).resolves.toBeNull();
  });

  it('corta a los 10 s si Stadia no contesta', async () => {
    let cortado = false;
    const buscar = (_url: string | URL | Request, opciones?: RequestInit) =>
      hastaElCorte<Response>(opciones, () => (cortado = true));
    const pedido = pedirAStadia(tramos, 'clave-de-prueba', buscar);
    jest.advanceTimersByTime(TIEMPO_LIMITE_MS - 1);
    expect(cortado).toBe(false);
    jest.advanceTimersByTime(1);
    await expect(pedido).resolves.toBeNull();
    expect(cortado).toBe(true);
    expect(TIEMPO_LIMITE_MS).toBe(10_000);
  });

  it('corta también si el cuerpo no termina de llegar', async () => {
    let cortado = false;
    const buscar = async (_url: string | URL | Request, opciones?: RequestInit) =>
      contestar(200, () => hastaElCorte(opciones, () => (cortado = true)));
    const pedido = pedirAStadia(tramos, 'clave-de-prueba', buscar);
    await jest.advanceTimersByTimeAsync(TIEMPO_LIMITE_MS);
    await expect(pedido).resolves.toBeNull();
    expect(cortado).toBe(true);
  });
});
