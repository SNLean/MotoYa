import type { Publicacion } from '@/types/models';

export type Promocion = { id: string; marca: string; autor: string };
export type Anuncio = {
  vistaPrevia?: boolean;
  id: string;
  marca: string;
  texto: string;
  ciudad?: string;
  provincia?: string;
  enlace?: string;
  fotos: string[];
  logo?: string;
  video?: string;
  vence: number;
};
export type Asignacion = string | Anuncio;
export type FilaMuro = { posicion: number; marca?: string } & (
  { publicacion: Publicacion; anuncio?: never } | { anuncio: Anuncio; publicacion?: never }
);
export const INTERVALO = 8;

export function destinoComercial(valor: unknown) {
  if (typeof valor !== 'string' || !/^https:\/\//i.test(valor)) return;
  try {
    const url = new URL(valor);
    if (url.hostname && !url.username && !url.password) return url.href;
  } catch {
    // Un enlace inválido no debe impedir leer el resto del Muro.
  }
}

/** Los medios del banco se resuelven solo en el bucket privado de Ads. */
export async function prepararAnuncio(
  respuesta: { id: string; marca: string; anuncio: Record<string, unknown> },
  firmar: (rutas: string[]) => Promise<string[]>,
): Promise<Anuncio | undefined> {
  const { id, marca, anuncio: a } = respuesta;
  if (!id || !marca || a.id !== id || a.marca !== marca || typeof a.texto !== 'string') return;
  const fotos = a.fotos ?? [];
  if (!Array.isArray(fotos) || fotos.length > 10) return;
  const rutas = [...fotos];
  if (a.logo) rutas.push(a.logo);
  if (a.video) rutas.push(a.video);
  if (
    rutas.some(
      (r) =>
        typeof r !== 'string' || !/^[\da-f-]{36}\/[\da-f-]{36}\.(jpe?g|png|webp|mp4)$/i.test(r),
    )
  )
    return;
  // Descartar el anuncio antes de vencer las firmas o al finalizar su último día argentino.
  const fin = a.fin ? Date.parse(`${a.fin}T23:59:59.999-03:00`) : Infinity;
  const vence = Math.min(fin, Date.now() + 29 * 60_000);
  if (!(vence > Date.now())) return;
  const urls = rutas.length ? await firmar(rutas) : [];
  if (urls.length !== rutas.length || urls.some((url) => !url)) return;
  return {
    id,
    marca,
    texto: a.texto,
    vence,
    ciudad: typeof a.ciudad === 'string' ? a.ciudad : undefined,
    provincia: typeof a.provincia === 'string' ? a.provincia : undefined,
    enlace: destinoComercial(a.enlace),
    fotos: urls.slice(0, fotos.length),
    logo: a.logo ? urls[fotos.length] : undefined,
    video: a.video ? urls[urls.length - 1] : undefined,
  };
}

/** Solo Inicio tiene espacios comerciales. Una publicación elegida no aparece dos veces. */
export function armarMuro(
  publicaciones: Publicacion[],
  activas: Promocion[],
  elegidas: ReadonlyMap<number, Asignacion>,
  limite: number,
): FilaMuro[] {
  const anuncios = new Map(activas.map((p) => [p.id, p]));
  const porId = new Map(publicaciones.map((p) => [p.id, p]));
  const filas: FilaMuro[] = [];
  const previa = elegidas.get(0);
  if (typeof previa === 'object' && previa.vistaPrevia) {
    filas.push({ anuncio: previa, posicion: 0, marca: previa.marca });
  }
  let posicion = 0;
  for (const publicacion of publicaciones.slice(0, limite)) {
    if (anuncios.has(publicacion.id)) continue;
    filas.push({ publicacion, posicion: ++posicion });
    if (posicion % INTERVALO !== 0) continue;
    const id = elegidas.get(posicion);
    if (typeof id === 'object') {
      filas.push({ anuncio: id, posicion, marca: id.marca });
      continue;
    }
    const anuncio = id && anuncios.get(id);
    const original = id && porId.get(id);
    if (anuncio && original && original.autorId === anuncio.autor) {
      filas.push({ publicacion: original, posicion, marca: anuncio.marca });
    }
  }
  return filas;
}
