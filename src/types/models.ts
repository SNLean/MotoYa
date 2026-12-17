/**
 * Modelo de datos de MotoYa.
 * Hoy se alimenta con datos de prueba locales; los nombres de campos están
 * pensados para mapear 1 a 1 con las tablas de Supabase en la próxima etapa.
 */

import type { RutaCompartida } from '@/lib/ruta-compartida';

export type Id = string;

/** Fecha en formato ISO 8601. */
export type FechaIso = string;

export type Moto = {
  marca: string;
  modelo: string;
  anio: number;
  /** Patente normalizada, sin espacios: "A123BCD" o "123ABC". */
  patente: string;
};

/** Lo que cualquier persona de la comunidad puede ver de un perfil. */
export type PerfilPublico = {
  id: Id;
  /** Nombre y apellido, como la persona lo escribió. */
  nombreCompleto: string;
  ciudad?: string;
  bio?: string;
  /** La patente nunca se muestra a otras personas. */
  moto: Omit<Moto, 'patente'> | null;
};

/** El perfil completo de la persona que usa la app (incluye datos privados). */
export type MiPerfil = {
  /** El mismo id que la cuenta de Supabase Auth. */
  id: Id;
  nombreCompleto: string;
  /** Solo números, sin puntos. */
  dni: string;
  /** 10 números: código de área + número, sin 0 ni 15. Ej.: "1123456789". */
  telefono: string;
  /** Mail de la cuenta: es también el usuario para ingresar. */
  email: string;
  ciudad?: string;
  bio?: string;
  moto: Moto | null;
  creadoEn: FechaIso;
  /**
   * Qué versión de la política de privacidad y de los términos aceptó y
   * cuándo (`src/lib/terminos.ts`). `null` solo en perfiles creados antes de
   * que la app lo pidiera.
   */
  terminos: AceptacionTerminos | null;
};

/** Consentimiento expreso a la política de privacidad y a los términos (Ley 25.326). */
export type AceptacionTerminos = {
  /** Versión aceptada (`VERSION_TERMINOS`). */
  version: number;
  aceptadosEn: FechaIso;
};

export type Comentario = {
  id: Id;
  autorId: Id;
  texto: string;
  creadoEn: FechaIso;
};

export type Publicacion = {
  ruta?: RutaCompartida;
  fotos?: string[];
  id: Id;
  autorId: Id;
  texto: string;
  creadaEn: FechaIso;
  /** Ids de quienes pusieron "me gusta". */
  meGusta: Id[];
  comentarios: Comentario[];
  /** Si es un repost, el id de la publicación original. */
  repostDe?: Id;
};

export const CATEGORIAS_ARTICULO = [
  'Motos',
  'Repuestos',
  'Indumentaria',
  'Accesorios',
  'Otros',
] as const;
export type CategoriaArticulo = (typeof CATEGORIAS_ARTICULO)[number];

export type EstadoArticulo = 'Nuevo' | 'Usado';

/** Publicación del marketplace entre personas. */
export type Articulo = {
  id: Id;
  vendedorId: Id;
  titulo: string;
  /** Precio en pesos argentinos. */
  precio: number;
  /**
   * Precio antes de una rebaja: se muestra tachado junto al nuevo, en rojo. Solo existe
   * mientras `precio` sea menor; lo pone y lo saca `editarArticulo` (`src/lib/rebaja.ts`).
   */
  precioAnterior?: number;
  categoria: CategoriaArticulo;
  estado: EstadoArticulo;
  descripcion: string;
  ubicacion: string;
  /**
   * Fotos en el orden que eligió el vendedor; la primera es la portada del Market.
   * Por ahora son archivos del teléfono (`file://`, o `data:` en la web): se suben al
   * servidor en la etapa de fotos. Al publicar se pide al menos una (`MIN_FOTOS`).
   */
  fotos: string[];
  creadoEn: FechaIso;
  /**
   * Cuándo el vendedor lo marcó como vendido. Sigue a la vista, con la etiqueta «Vendido»,
   * durante `VENDIDO_A_LA_VISTA_MS` (10 minutos) y después se borra (`src/lib/vendidos.ts`).
   */
  vendidoEn?: FechaIso;
};

export type AdjuntoChat = {
  tipo: 'foto' | 'video' | 'audio';
  ruta: string;
};

export type Mensaje = {
  id: Id;
  autorId: Id;
  texto: string;
  enviadoEn: FechaIso;
  historiaId?: Id;
  adjunto?: AdjuntoChat;
};

export type Chat = {
  id: Id;
  tipo: 'directo' | 'grupo';
  /** Solo para grupos. */
  nombre?: string;
  miembros: Id[];
  desactivados?: Id[];
  mensajes: Mensaje[];
};

export type SolicitudAmistad = {
  id: Id;
  deId: Id;
  paraId: Id;
  creadaEn: FechaIso;
};

export type TipoPedido = 'viaje' | 'paquete';
export type EstadoPedido = 'buscando' | 'aceptado' | 'terminado' | 'cancelado';

/** Pedido de viaje o de envío de un paquete. */
export type Pedido = {
  id: Id;
  tipo: TipoPedido;
  solicitanteId: Id;
  origen: string;
  destino: string;
  /** Para paquetes: qué se envía. Para viajes: alguna aclaración. */
  detalle: string;
  /** Precio que ofrece quien pide, en pesos argentinos. */
  precioOfrecido: number;
  estado: EstadoPedido;
  conductorId?: Id;
  creadoEn: FechaIso;
};
