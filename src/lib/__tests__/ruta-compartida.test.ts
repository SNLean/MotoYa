import { expect, it } from '@jest/globals';

import {
  ajustarTrazado,
  armarRutaCompartida,
  tomarTramo,
  rutasGuardadas,
  sumarAlRecorrido,
} from '../ruta-compartida';

const inicio = { latitude: -34, longitude: -58, speed: 22 };
const fin = { latitude: -35, longitude: -59, speed: 12 };

const p = (x: number, y: number) => ({ latitude: y / 111320, longitude: x / 111320 });
const trazado = [p(0, 0), p(1000, 0), p(1000, 1000), p(2000, 1000), p(2000, 0)];
const publicada = armarRutaCompartida('planificada', trazado, [], 4000, 400);

it('previsualiza el arrastre local sin modificar los extremos ni el borrador', () => {
  const mover = tomarTramo(trazado, p(500, 0), 100);
  expect(mover?.(p(500, 200))).toEqual([trazado[0], p(500, 200), ...trazado.slice(1)]);
  expect(mover?.(p(500, 300))).toEqual([trazado[0], p(500, 300), ...trazado.slice(1)]);
  expect(tomarTramo(trazado, trazado[0], 100)).toBeUndefined();
  expect(trazado).toHaveLength(5);
});

it('calcula solo el acceso y conserva incluso el desvío más largo de la publicación', async () => {
  const gps = p(500, -500);
  const ruta = await sumarAlRecorrido(publicada, gps, async ({ origen, destino, intermedias }) => {
    expect(origen).toEqual(gps);
    expect(destino.longitude).toBeCloseTo(gps.longitude, 6);
    expect(destino.latitude).toBe(0);
    expect(intermedias).toEqual([]);
    return {
      puntos: [gps, destino],
      distanciaMetros: 500,
      duracionSegundos: 50,
      maniobras: [{ indice: 1, tipo: 4, calle: '', instruccion: 'Llegaste' }],
    };
  });
  expect(ruta.puntos.slice(-4)).toEqual(publicada.puntos.slice(1));
  expect(ruta.maniobras).toEqual([]);
  expect(ruta.distanciaMetros).toBeCloseTo(4000, 0);
});

it('ya en el recorrido se suma sin consultar al proveedor ni volver al inicio', async () => {
  const ruta = await sumarAlRecorrido(publicada, p(1000, 500), async () => {
    throw Error('No corresponde');
  });
  expect(ruta.puntos.slice(1)).toEqual(publicada.puntos.slice(2));
  expect(ruta.distanciaMetros).toBeCloseTo(2500, 0);
});

it('no inventa un enlace cuando el proveedor deja al usuario lejos del trazado', async () => {
  await expect(
    sumarAlRecorrido(publicada, p(500, -500), async () => ({
      puntos: [p(500, -500), p(500, -300)],
      distanciaMetros: 200,
      duracionSegundos: 20,
    })),
  ).rejects.toThrow('acceso');
});

it('ajusta por calles en orden sin publicar guías ni crear paradas', async () => {
  const guia = p(1000, 1000);
  const desvio = p(500, 200);
  const anterior = { ruta: publicada, guias: [guia] };
  const nuevo = await ajustarTrazado(anterior, p(500, 0), desvio, -1, async ({ intermedias }) => {
    expect(intermedias).toEqual([desvio, guia]);
    return { ...publicada, puntos: [p(1, 0), p(100, 0), ...intermedias, p(2001, 0)] };
  });
  expect(nuevo.ruta.paradas).toEqual(publicada.paradas);
  expect(nuevo.ruta).not.toHaveProperty('guias');
  expect(nuevo.ruta.puntos).toEqual([trazado[0], p(100, 0), desvio, guia, trazado[4]]);
  const movida = await ajustarTrazado(nuevo, desvio, p(400, 300), 0, async ({ intermedias }) => {
    expect(intermedias).toHaveLength(2);
    return { ...publicada, puntos: [trazado[0], ...intermedias, trazado[4]] };
  });
  expect(movida.ruta.paradas).toEqual(publicada.paradas);
  expect(anterior.guias).toEqual([guia]);
  await expect(
    ajustarTrazado(anterior, desvio, p(500, 400), -1, async () => publicada),
  ).rejects.toThrow('calle');
});

it('lista solo recorridos guardados visibles, sin repetir el original de una cita', () => {
  const base = {
    id: 'texto',
    autorId: 'a',
    texto: 'Salida',
    creadaEn: '',
    meGusta: [],
    comentarios: [],
  };
  const ruta = armarRutaCompartida('recorrida', [inicio, fin], [], 1500, 70);
  const original = { ...base, id: 'original', ruta };
  const cita = { ...base, id: 'cita', repostDe: original.id };
  const ids = ['cita', 'texto', 'otra', 'original', 'eliminada'];
  expect(rutasGuardadas(ids, [base, original, cita, { ...original, id: 'otra' }])).toEqual([
    { id: 'original', guardadoId: 'cita', ruta },
    { id: 'otra', guardadoId: 'otra', ruta },
  ]);
  expect(rutasGuardadas(ids, [base, cita])).toEqual([]);
});

it('conserva extremos y descarta telemetría al acotar una grabación larga', () => {
  const ruta = armarRutaCompartida('recorrida', [...Array(4000).fill(inicio), fin], [], 1500, 70);
  expect(ruta.puntos).toHaveLength(3000);
  expect(ruta.paradas.map((p) => p.coordenada)).toEqual([
    { latitude: -34, longitude: -58 },
    { latitude: -35, longitude: -59 },
  ]);
  expect(JSON.stringify(ruta)).not.toContain('speed');
});

it('respeta la escala y usa los extremos reales de la calle, no la lectura inicial', () => {
  const paradas = [inicio, fin, fin].map((coordenada, i) => ({ nombre: `P${i}`, coordenada }));
  const calle = { latitude: -34.001, longitude: -58 };
  const ruta = armarRutaCompartida('planificada', [calle, fin], paradas, 120.3, 60);
  expect(ruta.paradas[0].coordenada).toEqual(calle);
  expect(ruta.paradas[1]).toEqual({ nombre: 'P1', coordenada: ruta.puntos[1] });
  expect(() => armarRutaCompartida('recorrida', [fin, fin], [], 12, 50)).toThrow();
});
