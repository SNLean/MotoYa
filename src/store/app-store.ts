import { useMemo, useSyncExternalStore } from 'react';
import { create } from 'zustand';
import { createJSONStorage, persist } from 'zustand/middleware';

import { crearSemilla, type DatosComunidad } from '@/data/semilla';
import { almacenamientoDelEstado } from '@/lib/almacenamiento';
import * as servidorAmistades from '@/lib/datos/amistades';
import { ErrorDatos } from '@/lib/datos/error';
import * as servidorChats from '@/lib/datos/chats';
import * as servidorMarket from '@/lib/datos/market';
import * as servidorPedidos from '@/lib/datos/pedidos';
import * as servidorPublicaciones from '@/lib/datos/publicaciones';
import { validarFotos } from '@/lib/fotos';
import { precioAnteriorTrasCambio } from '@/lib/rebaja';
import type { RutaCompartida } from '@/lib/ruta-compartida';
import type { Promocion } from '@/lib/promociones';
import { supabase } from '@/lib/supabase';
import { estaVencido } from '@/lib/vendidos';
import { nuevoId } from '@/lib/ids';
import type {
  AceptacionTerminos,
  Articulo,
  Chat,
  Id,
  Mensaje,
  MiPerfil,
  Moto,
  Pedido,
  PerfilPublico,
  Publicacion,
} from '@/types/models';

export type EstadoApp = DatosComunidad & {
  yo: MiPerfil | null;
  bloqueados?: Id[];
  promociones?: Promocion[];
  guardados?: Id[] | null;
};

export type DatosRegistro = Pick<
  MiPerfil,
  'nombreCompleto' | 'dni' | 'telefono' | 'email' | 'moto'
> & {
  /** Sin la casilla de la política y los términos marcada no se crea la cuenta. */
  terminos: AceptacionTerminos;
};
export type DatosArticulo = Omit<
  Articulo,
  'id' | 'vendedorId' | 'creadoEn' | 'vendidoEn' | 'precioAnterior'
>;
export type DatosPedido = Pick<
  Pedido,
  'tipo' | 'origen' | 'destino' | 'detalle' | 'precioOfrecido'
>;

type Acciones = {
  /** Modo de prueba (sin Supabase): crea un perfil solo en este teléfono. */
  registrar: (datos: DatosRegistro) => void;
  /**
   * Guarda el perfil de la cuenta que inició sesión. Si es otra persona que la
   * anterior, arranca de cero con los datos de prueba de la comunidad.
   */
  iniciarSesion: (perfil: MiPerfil) => void;
  cerrarSesion: () => void;
  marcarGuardado: (id: Id, guardar: boolean) => Promise<void>;
  /**
   * Pone los perfiles públicos que vinieron de Supabase (sin el propio), junto a las
   * personas de prueba que siguen haciendo falta para los temas que todavía no pasaron.
   */
  recibirUsuarios: (perfiles: PerfilPublico[]) => void;
  actualizarMoto: (moto: Moto | null) => void;

  // Con Supabase escriben primero en la base y rechazan con un `ErrorDatos` si falla.
  publicar: (texto: string, fotos?: string[], ruta?: RutaCompartida) => Promise<void>;
  alternarMeGusta: (publicacionId: Id) => Promise<void>;
  comentar: (publicacionId: Id, texto: string) => Promise<void>;
  compartir: (publicacionId: Id, cita?: string, fotos?: string[]) => Promise<void>;
  /** Pone las publicaciones que vinieron de Supabase. */
  recibirPublicaciones: (publicaciones: Publicacion[]) => void;
  eliminarPublicacion: (id: Id) => Promise<void>;
  bloquearPersona: (id: Id) => Promise<void>;
  recibirBloqueos: (ids: Id[]) => void;

  // Con Supabase escriben primero en la base y rechazan con un `ErrorDatos` si falla.
  enviarSolicitud: (paraId: Id) => Promise<void>;
  aceptarSolicitud: (solicitudId: Id) => Promise<void>;
  /** Rechaza una solicitud recibida o cancela una enviada. */
  eliminarSolicitud: (solicitudId: Id) => Promise<void>;
  eliminarAmigo: (personaId: Id) => Promise<void>;
  /** Pone los amigos y las solicitudes que vinieron de Supabase. */
  recibirAmistades: (datos: Pick<EstadoApp, 'amigos' | 'solicitudes'>) => void;

  /** Devuelve el chat directo con esa persona, creándolo si no existe. */
  // Con Supabase escriben primero en la base.
  abrirChatDirecto: (personaId: Id) => Promise<Id>;
  enviarMensaje: (chatId: Id, texto: string, historiaId?: string) => Promise<void>;
  crearGrupo: (nombre: string, miembros: Id[]) => Promise<Id>;
  /** Pone los chats que vinieron de Supabase. */
  recibirChats: (chats: Chat[]) => void;
  /** Suma un mensaje que llegó en vivo; si es de un chat que no está, recarga los chats. */
  recibirMensaje: (chatId: Id, mensaje: Mensaje) => void;

  // Con Supabase escriben primero en la base y rechazan con un `ErrorDatos` si falla.
  publicarArticulo: (datos: DatosArticulo) => Promise<Id>;
  /**
   * Cambia los datos y las fotos de un artículo propio que no esté vendido.
   * Devuelve si lo cambió.
   */
  editarArticulo: (articuloId: Id, datos: DatosArticulo) => Promise<boolean>;
  /** Solo el vendedor, y solo si todavía no estaba vendido. */
  marcarVendido: (articuloId: Id) => Promise<void>;
  /** Deshace «vendido» (solo el vendedor), mientras el artículo siga a la vista. */
  desmarcarVendido: (articuloId: Id) => Promise<void>;
  /** Borra un artículo propio (vendido o no) y lo devuelve, para borrar sus fotos. */
  borrarArticulo: (articuloId: Id) => Promise<Articulo | null>;
  /** Pone los artículos que vinieron de Supabase. */
  recibirArticulos: (articulos: Articulo[]) => void;
  /**
   * Saca del store los vendidos que ya pasaron sus 10 minutos y los devuelve (para borrar
   * sus fotos y, con Supabase, los propios de la base).
   */
  quitarVendidos: (ahora: number) => Articulo[];

  // Con Supabase escriben primero en la base, que valida las mismas reglas.
  crearPedido: (datos: DatosPedido) => Promise<Id>;
  cancelarPedido: (pedidoId: Id) => Promise<void>;
  aceptarPedido: (pedidoId: Id) => Promise<void>;
  terminarPedido: (pedidoId: Id) => Promise<void>;
  /** Pone los pedidos que vinieron de Supabase. */
  recibirPedidos: (pedidos: Pedido[]) => void;
};

export type AppStore = EstadoApp & Acciones;

const ESTADO_INICIAL: EstadoApp = {
  promociones: undefined,
  guardados: supabase ? null : [],
  bloqueados: [],
  yo: null,
  usuarios: {},
  publicaciones: [],
  articulos: [],
  chats: [],
  amigos: [],
  solicitudes: [],
  pedidos: [],
};

const ahoraIso = () => new Date().toISOString();

export const useAppStore = create<AppStore>()(
  persist(
    (set, get) => {
      /** Id de la persona registrada; las acciones no hacen nada sin sesión. */
      const miId = () => get().yo?.id;

      return {
        ...ESTADO_INICIAL,

        registrar: (datos) => {
          const id = nuevoId('u');
          set({
            ...crearSemilla(id),
            guardados: [],
            bloqueados: [],
            yo: { ...datos, id, creadoEn: ahoraIso() },
          });
        },

        iniciarSesion: (perfil) => {
          if (get().yo?.id === perfil.id) set({ yo: perfil });
          else
            set({
              ...semillaDeLaCuenta(perfil.id, supabase !== null),
              promociones: undefined,
              guardados: supabase ? null : [],
              bloqueados: [],
              yo: perfil,
            });
        },

        cerrarSesion: () => set(ESTADO_INICIAL),
        marcarGuardado: async (id, guardar) => {
          const yo = miId();
          if (!yo || !get().publicaciones.some((p) => p.id === id))
            throw new Error('Publicación no disponible.');
          if (supabase) await servidorPublicaciones.cambiarGuardado(id, yo, guardar);
          if (miId() !== yo) return;
          set((s) => {
            const ids = s.guardados ?? [];
            if (guardar && ids.includes(id)) return s;
            return { guardados: guardar ? [id, ...ids] : ids.filter((otro) => otro !== id) };
          });
        },

        recibirUsuarios: (perfiles) => {
          const yo = miId();
          if (!yo) return;
          const reales = perfiles.filter((p) => p.id !== yo).map((p) => [p.id, p]);
          set({ usuarios: Object.fromEntries(reales) });
        },

        actualizarMoto: (moto) => {
          const yo = get().yo;
          if (yo) set({ yo: { ...yo, moto } });
        },

        publicar: async (texto, fotos = [], ruta) => {
          if (ruta && fotos.length) throw new ErrorDatos('Elegí una ruta o fotos para publicar.');
          const autorId = miId();
          const limpio = texto.trim();
          if (!autorId || !limpio) return;
          const publicacion: Publicacion = supabase
            ? await servidorPublicaciones.guardarPublicacion(autorId, limpio, undefined, fotos, ruta)
            : {
                id: nuevoId('p'),
                autorId,
                texto: limpio,
                fotos,
                ...(ruta ? { ruta } : {}),
                creadaEn: ahoraIso(),
                meGusta: [],
                comentarios: [],
              };
          set((s) => ({ publicaciones: [publicacion, ...s.publicaciones] }));
        },

        alternarMeGusta: async (publicacionId) => {
          const yo = miId();
          const publicacion = get().publicaciones.find((p) => p.id === publicacionId);
          if (!yo || !publicacion) return;
          const poner = !publicacion.meGusta.includes(yo);
          if (supabase) await servidorPublicaciones.guardarMeGusta(publicacionId, yo, poner);
          set((s) => ({
            publicaciones: s.publicaciones.map((p) => {
              if (p.id !== publicacionId) return p;
              const sinMi = p.meGusta.filter((id) => id !== yo);
              return { ...p, meGusta: poner ? [...sinMi, yo] : sinMi };
            }),
          }));
        },

        comentar: async (publicacionId, texto) => {
          const autorId = miId();
          const limpio = texto.trim();
          if (!autorId || !limpio) return;
          const comentario = supabase
            ? await servidorPublicaciones.guardarComentario(publicacionId, autorId, limpio)
            : { id: nuevoId('c'), autorId, texto: limpio, creadoEn: ahoraIso() };
          set((s) => ({
            publicaciones: s.publicaciones.map((p) =>
              p.id === publicacionId ? { ...p, comentarios: [...p.comentarios, comentario] } : p,
            ),
          }));
        },

        compartir: async (publicacionId, cita, fotos = []) => {
          const autorId = miId();
          const original = get().publicaciones.find((p) => p.id === publicacionId);
          if (!autorId || !original) throw new Error('Publicación no disponible.');
          const texto = cita?.trim() ?? '';
          if (cita !== undefined && (!texto || texto.length > 1000))
            throw new Error('Cita inválida.');
          // Compartir un repost comparte la publicación original.
          const repostDe = original.repostDe ?? original.id;
          if (fotos.length && get().publicaciones.find((p) => p.id === repostDe)?.ruta) {
            throw new ErrorDatos('No podés agregar fotos al citar una ruta.');
          }
          const repost: Publicacion = supabase
            ? await servidorPublicaciones.guardarPublicacion(autorId, texto, repostDe, fotos)
            : {
                id: nuevoId('p'),
                autorId,
                texto,
                fotos,
                creadaEn: ahoraIso(),
                meGusta: [],
                comentarios: [],
                repostDe,
              };
          if (miId() === autorId) set((s) => ({ publicaciones: [repost, ...s.publicaciones] }));
        },

        enviarSolicitud: async (paraId) => {
          const deId = miId();
          if (!deId || deId === paraId) return;
          const { amigos, solicitudes } = get();
          const yaExiste = solicitudes.some(
            (s) =>
              (s.deId === deId && s.paraId === paraId) || (s.deId === paraId && s.paraId === deId),
          );
          if (amigos.includes(paraId) || yaExiste) return;
          const solicitud = supabase
            ? await servidorAmistades.mandarSolicitud(deId, paraId)
            : { id: nuevoId('s'), deId, paraId, creadaEn: ahoraIso() };
          if (miId() !== deId) return;
          set((s) =>
            s.amigos.includes(paraId) || s.solicitudes.some((x) => x.id === solicitud.id)
              ? s
              : { solicitudes: [...s.solicitudes, solicitud] },
          );
        },

        aceptarSolicitud: async (solicitudId) => {
          const yo = miId();
          const solicitud = get().solicitudes.find((s) => s.id === solicitudId);
          if (!yo || !solicitud || solicitud.paraId !== yo) return;
          if (supabase) await servidorAmistades.aceptarSolicitud(solicitudId);
          set((s) => ({
            solicitudes: s.solicitudes.filter((x) => x.id !== solicitudId),
            amigos: s.amigos.includes(solicitud.deId) ? s.amigos : [...s.amigos, solicitud.deId],
          }));
        },

        eliminarSolicitud: async (solicitudId) => {
          if (supabase) await servidorAmistades.borrarSolicitud(solicitudId);
          set((s) => ({ solicitudes: s.solicitudes.filter((x) => x.id !== solicitudId) }));
        },

        eliminarAmigo: async (personaId) => {
          const yo = miId();
          if (!yo) return;
          if (supabase) await servidorAmistades.terminarAmistad(yo, personaId);
          set((s) => ({ amigos: s.amigos.filter((id) => id !== personaId) }));
        },

        recibirArticulos: (articulos) => {
          if (miId()) set({ articulos });
        },

        eliminarPublicacion: async (id) => {
          const yo = miId();
          const post = get().publicaciones.find((p) => p.id === id);
          if (!yo || post?.autorId !== yo)
            throw new Error('Solo podés eliminar tus publicaciones.');
          if (supabase) await servidorPublicaciones.eliminarPublicacion(id);
          if (miId() === yo)
            set((s) => ({
              publicaciones: s.publicaciones.filter((p) => p.id !== id && p.repostDe !== id),
            }));
        },
        bloquearPersona: async (id) => {
          const yo = miId();
          if (!yo || yo === id) throw new Error('No se puede bloquear esa cuenta.');
          if (supabase) await servidorPublicaciones.bloquearPersona(yo, id);
          if (miId() === yo) get().recibirBloqueos([id]);
        },
        recibirBloqueos: (ids) => {
          if (!miId() || !ids.length) return;
          const bloqueados = [...new Set([...(get().bloqueados ?? []), ...ids])];
          // Invalidar también los avisos del banco: el cliente no recibe el UUID del solicitante.
          set((s) => ({
            bloqueados,
            promociones: s.promociones?.filter((p) => !bloqueados.includes(p.autor)),
          }));
          get().recibirPublicaciones(get().publicaciones);
          get().recibirChats(get().chats);
        },
        recibirPublicaciones: (publicaciones) => {
          if (!miId()) return;
          const bloqueados = get().bloqueados ?? [];
          const ocultas = new Set(
            publicaciones.filter((p) => bloqueados.includes(p.autorId)).map((p) => p.id),
          );
          set({
            publicaciones: publicaciones
              .filter((p) => !ocultas.has(p.id) && !(p.repostDe && ocultas.has(p.repostDe)))
              .map((p) => ({
                ...p,
                comentarios: p.comentarios.filter((c) => !bloqueados.includes(c.autorId)),
                meGusta: p.meGusta.filter((id) => !bloqueados.includes(id)),
              })),
          });
        },

        recibirAmistades: ({ amigos, solicitudes }) => {
          if (miId()) set({ amigos, solicitudes });
        },

        abrirChatDirecto: async (personaId) => {
          if (get().bloqueados?.includes(personaId)) throw new Error('Chat no disponible.');
          const yo = miId();
          if (!yo) throw new Error('Se necesita una sesión para abrir un chat.');
          const existente = get().chats.find(
            (c) =>
              c.tipo === 'directo' && c.miembros.includes(yo) && c.miembros.includes(personaId),
          );
          if (existente) return existente.id;
          const id = supabase ? await servidorChats.abrirChatDirecto(personaId) : nuevoId('ch');
          const chat: Chat = { id, tipo: 'directo', miembros: [yo, personaId], mensajes: [] };
          set((s) => ({
            chats: s.chats.some((c) => c.id === id) ? s.chats : [chat, ...s.chats],
          }));
          return id;
        },

        enviarMensaje: async (chatId, texto, historiaId) => {
          const chat = get().chats.find((c) => c.id === chatId);
          if (
            !chat ||
            (chat.tipo === 'directo' && (chat.desactivados?.length || chat.miembros.length < 2))
          )
            throw new Error('Chat no disponible.');
          const autorId = miId();
          const limpio = texto.trim();
          if (!autorId || !limpio) return;
          const mensaje = supabase
            ? await servidorChats.guardarMensaje(chatId, autorId, limpio, historiaId)
            : {
                id: nuevoId('m'),
                autorId,
                texto: limpio,
                enviadoEn: ahoraIso(),
                ...(historiaId ? { historiaId } : {}),
              };
          set((s) => ({ chats: servidorChats.sumarMensaje(s.chats, chatId, mensaje) }));
        },

        crearGrupo: async (nombre, miembros) => {
          const yo = miId();
          if (!yo) throw new Error('Se necesita una sesión para crear un grupo.');
          const otros = miembros.filter((id) => id !== yo);
          const id = supabase
            ? await servidorChats.crearGrupo(nombre.trim(), otros)
            : nuevoId('ch');
          const chat: Chat = {
            id,
            tipo: 'grupo',
            nombre: nombre.trim(),
            miembros: [yo, ...otros],
            mensajes: [],
          };
          set((s) => ({ chats: [chat, ...s.chats] }));
          return id;
        },

        recibirChats: (chats) => {
          const bloqueados = get().bloqueados ?? [];
          if (miId())
            set({
              chats: chats
                .filter(
                  (c) => c.tipo !== 'directo' || !c.miembros.some((id) => bloqueados.includes(id)),
                )
                .map((c) => ({
                  ...c,
                  mensajes: c.mensajes.filter((m) => !bloqueados.includes(m.autorId)),
                })),
            });
        },

        recibirMensaje: (chatId, mensaje) => {
          if (get().bloqueados?.includes(mensaje.autorId)) return;
          if (!miId()) return;
          if (!get().chats.some((c) => c.id === chatId)) {
            // Un chat nuevo que abrió otra persona: se trae entero.
            void servidorChats
              .cargarChats()
              .then((chats) => get().recibirChats(chats))
              .catch(() => {});
            return;
          }
          set((s) => ({ chats: servidorChats.sumarMensaje(s.chats, chatId, mensaje) }));
        },

        publicarArticulo: async (datos) => {
          const vendedorId = miId();
          if (!vendedorId) throw new Error('Se necesita una sesión para publicar.');
          const errorDeFotos = validarFotos(datos.fotos);
          if (errorDeFotos) throw new Error(errorDeFotos);
          const articulo: Articulo = supabase
            ? await servidorMarket.guardarArticuloNuevo(vendedorId, datos)
            : { ...datos, id: nuevoId('a'), vendedorId, creadoEn: ahoraIso() };
          set((s) => ({ articulos: [articulo, ...s.articulos] }));
          return articulo.id;
        },

        editarArticulo: async (articuloId, datos) => {
          const errorDeFotos = validarFotos(datos.fotos);
          if (errorDeFotos) throw new Error(errorDeFotos);
          const yo = miId();
          const original = get().articulos.find(
            (a) => a.id === articuloId && a.vendedorId === yo && !a.vendidoEn,
          );
          if (!original) return false;
          const precioAnterior = precioAnteriorTrasCambio(original, datos.precio);
          let editado: Articulo;
          if (supabase) {
            editado = await servidorMarket.guardarCambios(articuloId, datos, precioAnterior);
          } else {
            // Lo que no viene del formulario (id, vendedor, fecha) no cambia.
            const { precioAnterior: _, ...sinRebaja } = { ...original, ...datos };
            editado = precioAnterior === undefined ? sinRebaja : { ...sinRebaja, precioAnterior };
          }
          set((s) => ({ articulos: s.articulos.map((a) => (a.id === articuloId ? editado : a)) }));
          return true;
        },

        marcarVendido: async (articuloId) => {
          const yo = miId();
          const vendible = get().articulos.some(
            (a) => a.id === articuloId && a.vendedorId === yo && !a.vendidoEn,
          );
          if (!vendible) return;
          const vendidoEn = supabase
            ? await servidorMarket.guardarVendido(articuloId, true)
            : ahoraIso();
          if (!vendidoEn) return;
          set((s) => ({
            articulos: s.articulos.map((a) => (a.id === articuloId ? { ...a, vendidoEn } : a)),
          }));
        },

        desmarcarVendido: async (articuloId) => {
          const yo = miId();
          const vendido = get().articulos.some(
            (a) => a.id === articuloId && a.vendedorId === yo && a.vendidoEn,
          );
          if (!vendido) return;
          if (supabase) await servidorMarket.guardarVendido(articuloId, false);
          set((s) => ({
            articulos: s.articulos.map((a) => {
              if (a.id !== articuloId) return a;
              const { vendidoEn: _, ...sinVender } = a;
              return sinVender;
            }),
          }));
        },

        borrarArticulo: async (articuloId) => {
          const yo = miId();
          const articulo = get().articulos.find((a) => a.id === articuloId && a.vendedorId === yo);
          if (!articulo) return null;
          if (supabase) await servidorMarket.borrarArticuloDelServidor(articuloId);
          set((s) => ({ articulos: s.articulos.filter((a) => a.id !== articuloId) }));
          return articulo;
        },

        quitarVendidos: (ahora) => {
          const vencidos = get().articulos.filter((a) => estaVencido(a, ahora));
          if (vencidos.length > 0) {
            set((s) => ({ articulos: s.articulos.filter((a) => !estaVencido(a, ahora)) }));
          }
          return vencidos;
        },

        crearPedido: async (datos) => {
          const solicitanteId = miId();
          if (!solicitanteId) throw new Error('Se necesita una sesión para pedir.');
          const pedido: Pedido = supabase
            ? await servidorPedidos.guardarPedido(solicitanteId, datos)
            : {
                ...datos,
                id: nuevoId('pd'),
                solicitanteId,
                estado: 'buscando',
                creadoEn: ahoraIso(),
              };
          set((s) => ({ pedidos: [pedido, ...s.pedidos] }));
          return pedido.id;
        },

        cancelarPedido: async (pedidoId) => {
          const yo = miId();
          const cancelable = get().pedidos.some(
            (p) => p.id === pedidoId && p.solicitanteId === yo && p.estado === 'buscando',
          );
          if (!cancelable) return;
          const cancelado = supabase
            ? await servidorPedidos.cambiarEstado(pedidoId, { estado: 'cancelado' })
            : null;
          set((s) => ({
            pedidos: s.pedidos.map((p) =>
              p.id === pedidoId ? (cancelado ?? { ...p, estado: 'cancelado' }) : p,
            ),
          }));
        },

        aceptarPedido: async (pedidoId) => {
          const yo = get().yo;
          // Solo quien tiene moto puede llevar viajes o paquetes.
          if (!yo?.moto) return;
          const aceptable = get().pedidos.some(
            (p) => p.id === pedidoId && p.estado === 'buscando' && p.solicitanteId !== yo.id,
          );
          if (!aceptable) return;
          const aceptado = supabase
            ? await servidorPedidos.cambiarEstado(pedidoId, {
                estado: 'aceptado',
                conductor_id: yo.id,
              })
            : null;
          set((s) => ({
            pedidos: s.pedidos.map((p) =>
              p.id === pedidoId
                ? (aceptado ?? { ...p, estado: 'aceptado', conductorId: yo.id })
                : p,
            ),
          }));
        },

        terminarPedido: async (pedidoId) => {
          const yo = miId();
          // Lo termina quien lo lleva, cuando llegó o entregó el paquete.
          const terminable = get().pedidos.some(
            (p) => p.id === pedidoId && p.estado === 'aceptado' && p.conductorId === yo,
          );
          if (!terminable) return;
          const terminado = supabase
            ? await servidorPedidos.cambiarEstado(pedidoId, { estado: 'terminado' })
            : null;
          set((s) => ({
            pedidos: s.pedidos.map((p) =>
              p.id === pedidoId ? (terminado ?? { ...p, estado: 'terminado' }) : p,
            ),
          }));
        },

        recibirPedidos: (pedidos) => {
          if (miId()) set({ pedidos });
        },
      };
    },
    {
      name: 'motoya',
      version: 4,
      // El perfil propio (`yo`) no va a AsyncStorage: ver `src/lib/almacenamiento.ts`.
      storage: createJSONStorage(() => almacenamientoDelEstado),
      partialize: (estado) => estadoParaGuardar(estado, supabase !== null),
      migrate: (guardado, version) => migrarEstado(guardado, version) as AppStore,
    },
  ),
);

/**
 * Lleva el estado guardado por una versión anterior a la forma actual. Los pasos van en orden.
 * - v2: nombre completo, teléfono y mail. Los perfiles de prueba de la v1 no tienen esos
 *   datos, así que se vuelve a empezar desde la bienvenida.
 * - v3: los artículos tienen `fotos`; los guardados antes quedan sin fotos (`[]`).
 * - v4: el perfil propio tiene `terminos`. Los creados antes no aceptaron ninguna versión:
 *   quedan en `null` (nunca se inventa una aceptación).
 */
export function migrarEstado(guardado: unknown, version: number): unknown {
  if (version < 2) return ESTADO_INICIAL;
  let estado = guardado as { articulos?: Partial<Articulo>[]; yo?: Partial<MiPerfil> | null };
  if (version < 3 && Array.isArray(estado.articulos)) {
    estado = {
      ...estado,
      articulos: estado.articulos.map((a) => ({ ...a, fotos: a.fotos ?? [] })),
    };
  }
  if (version < 4 && estado.yo) {
    estado = { ...estado, yo: { ...estado.yo, terminos: estado.yo.terminos ?? null } };
  }
  return estado;
}

/** La comunidad vacía: con Supabase todo se llena con `cargarComunidad` (decisión 0028). */
const COMUNIDAD_VACIA: DatosComunidad = {
  usuarios: {},
  publicaciones: [],
  articulos: [],
  chats: [],
  amigos: [],
  solicitudes: [],
  pedidos: [],
};

/**
 * La comunidad con la que arranca una cuenta. La semilla queda solo para el modo de prueba;
 * con Supabase, todo viene de la base.
 */
export function semillaDeLaCuenta(id: Id, conSupabase: boolean): DatosComunidad {
  return conSupabase ? COMUNIDAD_VACIA : crearSemilla(id);
}

/**
 * Lo que se guarda en el teléfono. Con Supabase, nada de la comunidad: se vuelve a pedir al
 * abrir la app, y lo de otras personas no queda en el teléfono (decisión 0028).
 */
export function estadoParaGuardar<T extends EstadoApp>(estado: T, conSupabase: boolean): T {
  return conSupabase
    ? { ...estado, ...COMUNIDAD_VACIA, bloqueados: [], guardados: null, promociones: undefined }
    : estado;
}

/** Versión pública del perfil propio (sin DNI ni patente). */
export function perfilPublicoDe(yo: MiPerfil): PerfilPublico {
  const {
    dni: _dni,
    telefono: _telefono,
    email: _email,
    creadoEn: _creadoEn,
    terminos: _terminos,
    moto,
    ...resto
  } = yo;
  return {
    ...resto,
    moto: moto ? { marca: moto.marca, modelo: moto.modelo, anio: moto.anio } : null,
  };
}

/** Perfil público de cualquier persona, incluida la propia. */
export function usePerfil(id: Id | undefined): PerfilPublico | undefined {
  const yo = useAppStore((s) => s.yo);
  const otro = useAppStore((s) => (id ? s.usuarios[id] : undefined));
  return useMemo(() => (yo && id === yo.id ? perfilPublicoDe(yo) : otro), [yo, id, otro]);
}

export type Relacion =
  | { tipo: 'yo' }
  | { tipo: 'amigo' }
  | { tipo: 'enviada'; solicitudId: Id }
  | { tipo: 'recibida'; solicitudId: Id }
  | { tipo: 'ninguna' };

/** Relación de amistad entre la persona registrada y otra persona. */
export function useRelacion(personaId: Id): Relacion {
  const yo = useAppStore((s) => s.yo?.id);
  const amigos = useAppStore((s) => s.amigos);
  const solicitudes = useAppStore((s) => s.solicitudes);
  return useMemo(() => {
    if (personaId === yo) return { tipo: 'yo' };
    if (amigos.includes(personaId)) return { tipo: 'amigo' };
    const enviada = solicitudes.find((s) => s.deId === yo && s.paraId === personaId);
    if (enviada) return { tipo: 'enviada', solicitudId: enviada.id };
    const recibida = solicitudes.find((s) => s.deId === personaId && s.paraId === yo);
    if (recibida) return { tipo: 'recibida', solicitudId: recibida.id };
    return { tipo: 'ninguna' };
  }, [personaId, yo, amigos, solicitudes]);
}

/** `true` cuando el estado guardado en el dispositivo ya se cargó. */
export function useHidratado(): boolean {
  return useSyncExternalStore(
    (avisar) => useAppStore.persist.onFinishHydration(avisar),
    () => useAppStore.persist.hasHydrated(),
  );
}
