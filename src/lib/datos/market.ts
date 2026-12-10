/**
 * Market en Supabase (`supabase/schemas/market.sql`): los artículos y sus fotos, que van al
 * bucket privado `fotos-articulos` y se muestran con direcciones firmadas que vencen.
 */
import { ErrorDatos } from '@/lib/datos/error';
import { referenciaDeFotoEnServidor, rutaDeFotoEnServidor } from '@/lib/fotos';
import { supabase } from '@/lib/supabase';
import type { DatosArticulo } from '@/store/app-store';
import type { Articulo, CategoriaArticulo, EstadoArticulo, Id } from '@/types/models';

export const BUCKET = 'fotos-articulos';
/** Las direcciones firmadas duran 12 horas; se vuelven a pedir al volver a la app. */
const VIGENCIA_S = 12 * 60 * 60;

export type FilaArticulo = {
  id: string;
  vendedor_id: string;
  titulo: string;
  precio: number;
  precio_anterior: number | null;
  categoria: CategoriaArticulo;
  estado: EstadoArticulo;
  descripcion: string;
  ubicacion: string;
  fotos: string[];
  creado_en: string;
  vendido_en: string | null;
};

const COLUMNAS =
  'id, vendedor_id, titulo, precio, precio_anterior, categoria, estado, descripcion, ubicacion, fotos, creado_en, vendido_en';
const SIN_CONEXION = 'No pudimos actualizar el Market. Revisá tu conexión.';

// shortcut: trae los últimos 200 artículos; cuando el Market crezca, paginar y filtrar en la base.
const MAXIMO = 200;

function cliente() {
  if (!supabase) throw new ErrorDatos('Falta configurar Supabase.');
  return supabase;
}

export function filaAArticulo(fila: FilaArticulo): Articulo {
  const articulo: Articulo = {
    id: fila.id,
    vendedorId: fila.vendedor_id,
    titulo: fila.titulo,
    precio: Number(fila.precio),
    categoria: fila.categoria,
    estado: fila.estado,
    descripcion: fila.descripcion,
    ubicacion: fila.ubicacion,
    fotos: fila.fotos.map(referenciaDeFotoEnServidor),
    creadoEn: fila.creado_en,
  };
  return {
    ...articulo,
    ...(fila.precio_anterior !== null ? { precioAnterior: Number(fila.precio_anterior) } : {}),
    ...(fila.vendido_en ? { vendidoEn: fila.vendido_en } : {}),
  };
}

/** Las columnas para guardar los datos del formulario. Las fotos ya tienen que estar subidas. */
export function datosAColumnas(datos: DatosArticulo, precioAnterior?: number) {
  const fotos = datos.fotos.map((f) => {
    const ruta = rutaDeFotoEnServidor(f);
    if (!ruta) throw new ErrorDatos('No pudimos guardar las fotos. Probá de nuevo.');
    return ruta;
  });
  return {
    titulo: datos.titulo,
    precio: datos.precio,
    precio_anterior: precioAnterior ?? null,
    categoria: datos.categoria,
    estado: datos.estado,
    descripcion: datos.descripcion,
    ubicacion: datos.ubicacion,
    fotos,
  };
}

// --- Direcciones firmadas de las fotos ---

const firmadas = new Map<string, string>();

/** Olvida las direcciones firmadas (al cerrar sesión). */
export function olvidarDireccionesFirmadas(): void {
  firmadas.clear();
}

/** La dirección firmada de una foto, si ya se pidió. */
export function direccionFirmada(ruta: string): string | undefined {
  return firmadas.get(ruta);
}

/** Pide las direcciones firmadas de estas fotos (las subidas; el resto se ignora). */
export async function firmarFotos(fotos: readonly string[]): Promise<void> {
  const rutas = fotos.map(rutaDeFotoEnServidor).filter((r): r is string => r !== null);
  if (rutas.length === 0) return;
  const { data, error } = await cliente().storage.from(BUCKET).createSignedUrls(rutas, VIGENCIA_S);
  if (error) throw new ErrorDatos(SIN_CONEXION);
  for (const { path, signedUrl } of data) if (path && signedUrl) firmadas.set(path, signedUrl);
}

/** Sube una foto (ya recodificada, sin EXIF) a la carpeta de quien vende. Devuelve la ruta. */
export async function subirFoto(duenoId: Id, bytes: ArrayBuffer, archivo: string): Promise<string> {
  const ruta = `${duenoId}/${archivo}`;
  const { error } = await cliente()
    .storage.from(BUCKET)
    .upload(ruta, bytes, { contentType: 'image/jpeg', upsert: false });
  if (error) throw new ErrorDatos('No pudimos subir las fotos. Revisá tu conexión.');
  return ruta;
}

/** Borra fotos del bucket. Si falla, quedan (no rompe nada a quien usa la app). */
export async function borrarFotosDelServidor(rutas: string[]): Promise<void> {
  if (rutas.length === 0) return;
  await cliente().storage.from(BUCKET).remove(rutas);
  for (const ruta of rutas) firmadas.delete(ruta);
}

// --- Artículos ---

export async function cargarArticulos(): Promise<Articulo[]> {
  const { data, error } = await cliente()
    .from('articulos')
    .select(COLUMNAS)
    .order('creado_en', { ascending: false })
    .limit(MAXIMO)
    .returns<FilaArticulo[]>();
  if (error) throw new ErrorDatos(SIN_CONEXION);
  const articulos = data.map(filaAArticulo);
  await firmarFotos(articulos.flatMap((a) => a.fotos));
  return articulos;
}

export async function guardarArticuloNuevo(
  vendedorId: Id,
  datos: DatosArticulo,
): Promise<Articulo> {
  const { data, error } = await cliente()
    .from('articulos')
    .insert({ ...datosAColumnas(datos), vendedor_id: vendedorId })
    .select(COLUMNAS)
    .single<FilaArticulo>();
  if (error) throw new ErrorDatos('No pudimos publicar. Revisá tu conexión.');
  return filaAArticulo(data);
}

export async function guardarCambios(
  articuloId: Id,
  datos: DatosArticulo,
  precioAnterior?: number,
): Promise<Articulo> {
  const { data, error } = await cliente()
    .from('articulos')
    .update(datosAColumnas(datos, precioAnterior))
    .eq('id', articuloId)
    .select(COLUMNAS)
    .single<FilaArticulo>();
  if (error) throw new ErrorDatos('No pudimos guardar los cambios. Probá de nuevo.');
  return filaAArticulo(data);
}

/** Marca o desmarca vendido. Devuelve la hora de venta que puso la base (o `null`). */
export async function guardarVendido(articuloId: Id, vendido: boolean): Promise<string | null> {
  const { data, error } = await cliente()
    .from('articulos')
    .update({ vendido_en: vendido ? new Date().toISOString() : null })
    .eq('id', articuloId)
    .select('vendido_en')
    .single<{ vendido_en: string | null }>();
  if (error) throw new ErrorDatos('No pudimos guardar el cambio. Revisá tu conexión.');
  return data.vendido_en;
}

export async function borrarArticuloDelServidor(articuloId: Id): Promise<void> {
  const { error } = await cliente().from('articulos').delete().eq('id', articuloId);
  if (error) throw new ErrorDatos('No pudimos borrar el artículo. Revisá tu conexión.');
}
