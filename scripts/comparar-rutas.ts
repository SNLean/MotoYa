// TypeScript 6 ya no suma solo los tipos de `@types/`: los de Node llegan con `expo`.
/// <reference types="node" />
/**
 * Compara el Valhalla propio con Stadia Maps en recorridos fijos de CABA y el
 * GBA (decisión docs/decisiones/0019): cuánto tarda cada uno en contestar y
 * cuánto se parecen sus rutas en distancia y en tiempo. Es la prueba automática
 * de la migración: el interruptor `PROVEEDOR_DE_RUTAS` pasa a `propio` cuando
 * los números cumplen lo que pide docs/motoya-maps.md#pruebas.
 *
 * Usa el mismo código que la función `calcular-ruta`, así se mide lo mismo que
 * usa la app. Las claves van solo en la sesión de la terminal, nunca en un
 * archivo (pasos en docs/motoya-maps.md#pruebas):
 *
 *   npm run rutas:comparar
 */
import {
  leerRespuestaDeValhalla,
  pedirAlProveedor,
  proveedorPropio,
  proveedorStadia,
  type NombreDeProveedor,
  type Proveedor,
  type Punto,
  type Ruta,
} from '../supabase/functions/calcular-ruta/ruta.ts';

export type Recorrido = { nombre: string; zona: 'CABA' | 'GBA'; origen: Punto; destino: Punto };

const punto = (latitude: number, longitude: number): Punto => ({ latitude, longitude });

const OBELISCO = punto(-34.6037, -58.3816);

/**
 * Recorridos fijos, entre lugares públicos conocidos: cortos y largos, por
 * avenidas, autopistas y barrios. Son los mismos de las pruebas de campo.
 */
export const RECORRIDOS: Recorrido[] = [
  {
    nombre: 'Obelisco → Plaza Italia',
    zona: 'CABA',
    origen: OBELISCO,
    destino: punto(-34.581, -58.421),
  },
  {
    nombre: 'Retiro → Constitución',
    zona: 'CABA',
    origen: punto(-34.5912, -58.3747),
    destino: punto(-34.6276, -58.381),
  },
  {
    nombre: 'Parque Centenario → Barrancas de Belgrano',
    zona: 'CABA',
    origen: punto(-34.6066, -58.4357),
    destino: punto(-34.5626, -58.451),
  },
  {
    nombre: 'Liniers → Puerto Madero',
    zona: 'CABA',
    origen: punto(-34.6416, -58.5227),
    destino: punto(-34.611, -58.363),
  },
  {
    nombre: 'Parque Indoamericano → Ciudad Universitaria',
    zona: 'CABA',
    origen: punto(-34.664, -58.45),
    destino: punto(-34.542, -58.443),
  },
  {
    nombre: 'Caminito → Villa Urquiza',
    zona: 'CABA',
    origen: punto(-34.6393, -58.3626),
    destino: punto(-34.573, -58.487),
  },
  {
    nombre: 'Obelisco → Quilmes',
    zona: 'GBA',
    origen: OBELISCO,
    destino: punto(-34.7206, -58.2546),
  },
  {
    nombre: 'Avellaneda → Lanús',
    zona: 'GBA',
    origen: punto(-34.6623, -58.3653),
    destino: punto(-34.7068, -58.392),
  },
  {
    nombre: 'San Isidro → Tigre',
    zona: 'GBA',
    origen: punto(-34.472, -58.513),
    destino: punto(-34.4255, -58.5797),
  },
  {
    nombre: 'Morón → San Justo',
    zona: 'GBA',
    origen: punto(-34.653, -58.619),
    destino: punto(-34.6825, -58.5615),
  },
  {
    nombre: 'Lomas de Zamora → Aeropuerto de Ezeiza',
    zona: 'GBA',
    origen: punto(-34.76, -58.401),
    destino: punto(-34.815, -58.535),
  },
  {
    nombre: 'Obelisco → La Plata',
    zona: 'GBA',
    origen: OBELISCO,
    destino: punto(-34.9214, -57.9545),
  },
];

export type Medicion = {
  recorrido: string;
  proveedor: NombreDeProveedor;
  ms: number;
  /** `null`: no contestó a tiempo, contestó con error o sin camino. */
  ruta: Ruta | null;
};

/** El percentil `p` (de 0 a 100) por rango más cercano. `null` sin valores. */
export function percentil(valores: number[], p: number): number | null {
  if (valores.length === 0) return null;
  const ordenados = [...valores].sort((a, b) => a - b);
  const rango = Math.ceil((p / 100) * ordenados.length);
  return ordenados[Math.min(ordenados.length, Math.max(1, rango)) - 1];
}

/** Diferencia de `valor` respecto de `referencia`, en porcentaje y sin signo. */
export function diferencia(valor: number, referencia: number): number {
  if (referencia === 0) return valor === 0 ? 0 : 100;
  return (Math.abs(valor - referencia) / referencia) * 100;
}

export type Resumen = {
  porProveedor: {
    proveedor: NombreDeProveedor;
    total: number;
    fallas: number;
    p50: number | null;
    p95: number | null;
  }[];
  /** Cuánto se aleja la ruta propia de la de Stadia, en los recorridos que dieron los dos. */
  comparadas: number;
  distancia: { mediana: number | null; maxima: number | null };
  tiempo: { mediana: number | null; maxima: number | null };
};

export function resumir(mediciones: Medicion[]): Resumen {
  const proveedores = [...new Set(mediciones.map((m) => m.proveedor))];
  const porProveedor = proveedores.map((proveedor) => {
    const propias = mediciones.filter((m) => m.proveedor === proveedor);
    const tiempos = propias.filter((m) => m.ruta).map((m) => m.ms);
    return {
      proveedor,
      total: propias.length,
      fallas: propias.length - tiempos.length,
      p50: percentil(tiempos, 50),
      p95: percentil(tiempos, 95),
    };
  });

  const distancias: number[] = [];
  const tiempos: number[] = [];
  for (const propia of mediciones.filter((m) => m.proveedor === 'propio' && m.ruta)) {
    const deStadia = mediciones.find(
      (m) => m.proveedor === 'stadia' && m.recorrido === propia.recorrido && m.ruta,
    );
    if (!propia.ruta || !deStadia?.ruta) continue;
    distancias.push(diferencia(propia.ruta.distanciaMetros, deStadia.ruta.distanciaMetros));
    tiempos.push(diferencia(propia.ruta.duracionSegundos, deStadia.ruta.duracionSegundos));
  }
  const maxima = (valores: number[]) => (valores.length ? Math.max(...valores) : null);
  return {
    porProveedor,
    comparadas: distancias.length,
    distancia: { mediana: percentil(distancias, 50), maxima: maxima(distancias) },
    tiempo: { mediana: percentil(tiempos, 50), maxima: maxima(tiempos) },
  };
}

const conUnDecimal = (valor: number | null, unidad: string) =>
  valor === null ? '—' : `${(Math.round(valor * 10) / 10).toString().replace('.', ',')} ${unidad}`;

/** El informe en Markdown, para pegarlo en el registro de pruebas de docs/motoya-maps.md. */
export function informe(mediciones: Medicion[]): string {
  const filas = mediciones.map(({ recorrido, proveedor, ms, ruta }) => {
    const km = ruta ? conUnDecimal(ruta.distanciaMetros / 1000, 'km') : '—';
    const min = ruta ? conUnDecimal(ruta.duracionSegundos / 60, 'min') : '—';
    return `| ${recorrido} | ${proveedor} | ${ruta ? 'sí' : 'no'} | ${km} | ${min} | ${ms} ms |`;
  });
  const resumen = resumir(mediciones);
  const tiempos = resumen.porProveedor.map(
    ({ proveedor, total, fallas, p50, p95 }) =>
      `- **${proveedor}**: ${total - fallas} de ${total} rutas; p50 ${conUnDecimal(p50, 'ms')}, p95 ${conUnDecimal(p95, 'ms')}.`,
  );
  return [
    '| Recorrido | Proveedor | Ruta | Distancia | Tiempo | Respuesta |',
    '| --- | --- | --- | --- | --- | --- |',
    ...filas,
    '',
    ...tiempos,
    `- **Propio contra Stadia** (${resumen.comparadas} recorridos): distancia, mediana ${conUnDecimal(resumen.distancia.mediana, '%')} y máxima ${conUnDecimal(resumen.distancia.maxima, '%')}; tiempo, mediana ${conUnDecimal(resumen.tiempo.mediana, '%')} y máxima ${conUnDecimal(resumen.tiempo.maxima, '%')}.`,
  ].join('\n');
}

// ---------------------------------------------------------------------------
// Desde la terminal

async function medir(proveedor: Proveedor, recorrido: Recorrido): Promise<Medicion> {
  const inicio = performance.now();
  const respuesta = await pedirAlProveedor(proveedor, {
    origen: recorrido.origen,
    intermedias: [],
    destino: recorrido.destino,
  });
  const ms = Math.round(performance.now() - inicio);
  const ruta = respuesta?.ok ? leerRespuestaDeValhalla(respuesta.cuerpo) : null;
  return { recorrido: recorrido.nombre, proveedor: proveedor.nombre, ms, ruta };
}

async function main() {
  const clave = process.env.STADIA_MAPS_API_KEY?.trim();
  const proveedores = [
    proveedorPropio(process.env.VALHALLA_URL, process.env.VALHALLA_TOKEN),
    clave ? proveedorStadia(clave) : null,
  ].filter((p): p is Proveedor => p !== null);
  if (proveedores.length === 0) {
    console.log(
      'Faltan las claves: VALHALLA_URL (https) y VALHALLA_TOKEN, STADIA_MAPS_API_KEY, o las tres. Ver docs/motoya-maps.md#pruebas.',
    );
    process.exitCode = 1;
    return;
  }
  const mediciones: Medicion[] = [];
  // De a uno: así el tiempo de cada pedido no se mezcla con el de otro.
  for (const recorrido of RECORRIDOS) {
    for (const proveedor of proveedores) mediciones.push(await medir(proveedor, recorrido));
  }
  console.log(informe(mediciones));
}

// Corre solo desde la terminal (`node scripts/comparar-rutas.ts`), no cuando lo importan las pruebas.
if (process.argv[1]?.replace(/\\/g, '/').endsWith('scripts/comparar-rutas.ts')) void main();
