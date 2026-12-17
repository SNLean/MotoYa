import { afterEach, beforeEach, describe, expect, it, jest } from '@jest/globals';

import { cotizar } from '../cotizacion';
import {
  calcularRuta,
  decodificarLinea,
  esSinCamino,
  leerPedido,
  leerRespuestaDeValhalla,
  lineaDeRegistro,
  MAX_INTERMEDIAS,
  pedidoParaValhalla,
  pedirAlProveedor,
  proveedoresDeRuta,
  proveedorPropio,
  proveedorStadia,
  respuestaParaLaApp,
  TIEMPO_LIMITE_MS,
  type Punto,
  type Ruta,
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

  it('pide a Valhalla una ruta para moto, en kilómetros y con indicaciones en español', () => {
    const cuerpo = pedidoParaValhalla({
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
      directions_type: 'instructions',
      language: 'es-ES',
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

  describe('leerRespuestaDeValhalla', () => {
    const A = punto(-31.4, -64.2);
    const B = punto(-31.45, -64.25);
    const C = punto(-31.5, -64.3);
    const viaje = (legs: Punto[][], summary: unknown = { length: 1, time: 60 }) => ({
      trip: { legs: legs.map((puntos) => ({ shape: codificarLinea(puntos) })), summary },
    });

    it('junta los tramos en una sola línea, sin repetir el punto de unión', () => {
      const ruta = leerRespuestaDeValhalla(
        viaje([
          [A, B],
          [B, C],
        ]),
      );
      expect(ruta?.puntos).toEqual([A, B, C]);
    });

    it('conserva el índice de giro al quitar puntos repetidos e ignora la partida', () => {
      const tramo = {
        shape: codificarLinea([A, A, B, C]),
        maneuvers: [
          { type: 1, begin_shape_index: 0, instruction: 'Salí' },
          { type: 15, begin_shape_index: 2, instruction: 'Doblá', street_names: ['Moreno'] },
          { type: 4, begin_shape_index: 3, instruction: 'Llegada' },
          { type: 10, begin_shape_index: 9, instruction: 'Inválida' },
        ],
      };
      expect(leerRespuestaDeValhalla({ trip: { legs: [tramo] } })?.maniobras).toEqual([
        { indice: 1, tipo: 15, calle: 'Moreno', instruccion: 'Doblá' },
        { indice: 2, tipo: 4, calle: '', instruccion: 'Llegada' },
      ]);
    });

    it('lee la distancia en metros y la duración en segundos', () => {
      const ruta = leerRespuestaDeValhalla(viaje([[A, B]], { length: 12.3456, time: 1520.4 }));
      expect(ruta).toMatchObject({ distanciaMetros: 12346, duracionSegundos: 1520 });
    });

    it('da null sin viaje o con menos de dos puntos', () => {
      expect(leerRespuestaDeValhalla({})).toBeNull();
      expect(leerRespuestaDeValhalla(null)).toBeNull();
      expect(leerRespuestaDeValhalla({ trip: { legs: [] } })).toBeNull();
      expect(leerRespuestaDeValhalla(viaje([[A]]))).toBeNull();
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

describe('pedirAlProveedor', () => {
  const stadia = proveedorStadia('clave-de-prueba');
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

  it('manda el pedido de ruta en moto con la clave del proveedor en el encabezado y lee la respuesta', async () => {
    const pedidos: [string, RequestInit][] = [];
    const buscar = async (url: string | URL | Request, opciones?: RequestInit) => {
      pedidos.push([String(url), opciones ?? {}]);
      return contestar(200, async () => ({ trip: { legs: [] } }));
    };
    await expect(pedirAlProveedor(stadia, tramos, buscar)).resolves.toEqual({
      ok: true,
      estado: 200,
      cuerpo: { trip: { legs: [] } },
    });
    expect(pedidos).toHaveLength(1);
    const [url, opciones] = pedidos[0];
    expect(url).toBe(URL_DE_STADIA);
    expect(opciones.method).toBe('POST');
    expect(opciones.headers).toMatchObject({ Authorization: 'Stadia-Auth clave-de-prueba' });
    expect(JSON.parse(String(opciones.body))).toEqual(pedidoParaValhalla(tramos));
    // Contestó a tiempo: no queda esperando el tiempo límite.
    expect(jest.getTimerCount()).toBe(0);
  });

  it('un error que no es JSON igual devuelve el estado', async () => {
    const buscar = async () =>
      contestar(500, async () => {
        throw new SyntaxError('no es JSON');
      });
    await expect(pedirAlProveedor(stadia, tramos, buscar)).resolves.toEqual({
      ok: false,
      estado: 500,
      cuerpo: null,
    });
  });

  it('sin conexión devuelve null', async () => {
    const buscar = async () => {
      throw new TypeError('sin red');
    };
    await expect(pedirAlProveedor(stadia, tramos, buscar)).resolves.toBeNull();
  });

  it('corta a los 10 s si el proveedor no contesta', async () => {
    let cortado = false;
    const buscar = (_url: string | URL | Request, opciones?: RequestInit) =>
      hastaElCorte<Response>(opciones, () => (cortado = true));
    const pedido = pedirAlProveedor(stadia, tramos, buscar);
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
    const pedido = pedirAlProveedor(stadia, tramos, buscar);
    await jest.advanceTimersByTimeAsync(TIEMPO_LIMITE_MS);
    await expect(pedido).resolves.toBeNull();
    expect(cortado).toBe(true);
  });
});

describe('proveedores de la ruta', () => {
  const secretos =
    (valores: Record<string, string | undefined>) =>
    (nombre: string): string | undefined =>
      valores[nombre];
  const propio = { VALHALLA_URL: 'https://rutas.ejemplo.com/', VALHALLA_TOKEN: 'token-de-prueba' };

  it('sin el interruptor, todo va a Stadia, como siempre', () => {
    expect(proveedoresDeRuta(secretos({ STADIA_MAPS_API_KEY: 'clave' }))).toEqual({
      proveedores: [proveedorStadia('clave')],
      malConfigurado: false,
    });
    expect(
      proveedoresDeRuta(
        secretos({ STADIA_MAPS_API_KEY: 'clave', PROVEEDOR_DE_RUTAS: 'stadia', ...propio }),
      ).proveedores.map((p) => p.nombre),
    ).toEqual(['stadia']);
  });

  it('con «propio», primero el Valhalla propio y Stadia de respaldo', () => {
    const { proveedores, malConfigurado } = proveedoresDeRuta(
      secretos({ STADIA_MAPS_API_KEY: 'clave', PROVEEDOR_DE_RUTAS: ' Propio ', ...propio }),
    );
    expect(malConfigurado).toBe(false);
    expect(proveedores).toEqual([
      {
        nombre: 'propio',
        url: 'https://rutas.ejemplo.com/route',
        encabezados: { Authorization: 'Bearer token-de-prueba' },
      },
      proveedorStadia('clave'),
    ]);
  });

  it('el Valhalla propio anda sin Stadia, pero entonces no hay respaldo', () => {
    const { proveedores } = proveedoresDeRuta(
      secretos({ PROVEEDOR_DE_RUTAS: 'propio', ...propio }),
    );
    expect(proveedores.map((p) => p.nombre)).toEqual(['propio']);
  });

  it('si el interruptor pide algo que falta, sigue con Stadia y avisa', () => {
    for (const valores of [
      { PROVEEDOR_DE_RUTAS: 'propio' },
      { PROVEEDOR_DE_RUTAS: 'propio', VALHALLA_URL: propio.VALHALLA_URL },
      { PROVEEDOR_DE_RUTAS: 'propio', VALHALLA_TOKEN: propio.VALHALLA_TOKEN },
      { PROVEEDOR_DE_RUTAS: 'otro', ...propio },
    ]) {
      expect(proveedoresDeRuta(secretos({ STADIA_MAPS_API_KEY: 'clave', ...valores }))).toEqual({
        proveedores: [proveedorStadia('clave')],
        malConfigurado: true,
      });
    }
  });

  it('sin ninguna clave no hay proveedores', () => {
    expect(proveedoresDeRuta(secretos({})).proveedores).toEqual([]);
  });

  it('el Valhalla propio solo va por HTTPS y con token', () => {
    expect(proveedorPropio('http://rutas.ejemplo.com', 'token')).toBeNull();
    expect(proveedorPropio('rutas.ejemplo.com', 'token')).toBeNull();
    expect(proveedorPropio('https://rutas.ejemplo.com', ' ')).toBeNull();
    expect(proveedorPropio(undefined, 'token')).toBeNull();
    expect(proveedorPropio('https://rutas.ejemplo.com//', 'token')?.url).toBe(
      'https://rutas.ejemplo.com/route',
    );
  });
});

describe('calcularRuta', () => {
  const tramos = { origen: punto(-34.6, -58.38), intermedias: [], destino: punto(-34.62, -58.4) };
  const A = punto(-34.6, -58.38);
  const B = punto(-34.62, -58.4);
  const viaje = {
    trip: { legs: [{ shape: codificarLinea([A, B]) }], summary: { length: 3.2, time: 540 } },
  };
  const propio = proveedorPropio('https://rutas.ejemplo.com', 'token')!;
  const stadia = proveedorStadia('clave');

  const contestar = (estado: number, cuerpo: unknown) =>
    ({
      ok: estado >= 200 && estado < 300,
      status: estado,
      json: async () => cuerpo,
    }) as unknown as Response;

  /** Un `fetch` que contesta según la dirección y anota a quién se le preguntó. */
  const servidores = (respuestas: Record<string, Response | 'sin-red'>) => {
    const preguntados: string[] = [];
    const buscar = async (url: string | URL | Request) => {
      preguntados.push(String(url));
      const respuesta = respuestas[String(url)];
      if (respuesta === 'sin-red') throw new TypeError('sin red');
      return respuesta;
    };
    return { buscar, preguntados };
  };

  /** Un reloj que avanza 100 ms cada vez que se lo mira. */
  const reloj = () => {
    let ms = 0;
    return () => (ms += 100);
  };

  it('usa la ruta del primero que contesta', async () => {
    const { buscar, preguntados } = servidores({ [propio.url]: contestar(200, viaje) });
    const resultado = await calcularRuta([propio, stadia], tramos, buscar, reloj());
    expect(resultado).toEqual({
      tipo: 'ruta',
      ruta: { puntos: [A, B], distanciaMetros: 3200, duracionSegundos: 540 },
      proveedor: 'propio',
      intentos: [{ proveedor: 'propio', estado: 200, ms: 100 }],
    });
    expect(preguntados).toEqual([propio.url]);
  });

  it('si el Valhalla propio falla o no contesta, pasa a Stadia', async () => {
    for (const caido of [contestar(502, null), contestar(401, null), 'sin-red' as const]) {
      const { buscar, preguntados } = servidores({
        [propio.url]: caido,
        [stadia.url]: contestar(200, viaje),
      });
      const resultado = await calcularRuta([propio, stadia], tramos, buscar, reloj());
      expect(resultado.tipo).toBe('ruta');
      expect(resultado).toMatchObject({ proveedor: 'stadia' });
      expect(preguntados).toEqual([propio.url, stadia.url]);
    }
  });

  it('si no hay camino, no le pregunta a nadie más', async () => {
    const { buscar, preguntados } = servidores({
      [propio.url]: contestar(400, { error_code: 171 }),
      [stadia.url]: contestar(200, viaje),
    });
    const resultado = await calcularRuta([propio, stadia], tramos, buscar, reloj());
    expect(resultado).toEqual({
      tipo: 'sin-ruta',
      intentos: [{ proveedor: 'propio', estado: 400, ms: 100 }],
    });
    expect(preguntados).toEqual([propio.url]);
  });

  it('si todos fallan, es una falla del proveedor', async () => {
    const { buscar } = servidores({ [propio.url]: 'sin-red', [stadia.url]: contestar(500, null) });
    const resultado = await calcularRuta([propio, stadia], tramos, buscar, reloj());
    expect(resultado).toEqual({
      tipo: 'falla',
      intentos: [
        { proveedor: 'propio', estado: null, ms: 100 },
        { proveedor: 'stadia', estado: 500, ms: 100 },
      ],
    });
  });

  it('una respuesta sin camino legible es «sin ruta»', async () => {
    const { buscar } = servidores({ [stadia.url]: contestar(200, { trip: { legs: [] } }) });
    await expect(calcularRuta([stadia], tramos, buscar, reloj())).resolves.toMatchObject({
      tipo: 'sin-ruta',
    });
  });
});

describe('respuesta de la función', () => {
  const ruta: Ruta = {
    puntos: [punto(1, 1), punto(2, 2)],
    distanciaMetros: 8400,
    duracionSegundos: 1260,
  };
  const intentos = [{ proveedor: 'stadia' as const, estado: 200, ms: 812 }];

  it('con ruta, suma quién la calculó y el precio sugerido', () => {
    expect(respuestaParaLaApp({ tipo: 'ruta', ruta, proveedor: 'stadia', intentos })).toEqual({
      estado: 200,
      cuerpo: { ...ruta, proveedor: 'stadia', precioSugerido: cotizar(8400, 1260) },
    });
  });

  it('sin camino o con el proveedor caído, el mismo código que antes', () => {
    expect(respuestaParaLaApp({ tipo: 'sin-ruta', intentos })).toEqual({
      estado: 404,
      cuerpo: { error: 'sin-ruta' },
    });
    expect(respuestaParaLaApp({ tipo: 'falla', intentos })).toEqual({
      estado: 502,
      cuerpo: { error: 'proveedor' },
    });
  });

  it('el registro dice quién contestó y cuánto tardó, sin coordenadas', () => {
    const linea = lineaDeRegistro({
      tipo: 'ruta',
      ruta,
      proveedor: 'stadia',
      intentos: [
        { proveedor: 'propio', estado: null, ms: 10_000 },
        { proveedor: 'stadia', estado: 200, ms: 812 },
      ],
    });
    expect(linea).toBe(
      'calcular-ruta: ruta (propio sin respuesta en 10000 ms; stadia 200 en 812 ms)',
    );
    expect(linea).not.toMatch(/\d+\.\d+/);
  });
});
