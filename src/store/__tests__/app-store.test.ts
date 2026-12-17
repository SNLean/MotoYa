import { beforeEach, describe, expect, it } from '@jest/globals';
import { armarRutaCompartida } from '@/lib/ruta-compartida';

import {
  estadoParaGuardar,
  migrarEstado,
  perfilPublicoDe,
  semillaDeLaCuenta,
  useAppStore,
} from '@/store/app-store';

const estado = () => useAppStore.getState();

function registrar(conMoto = true) {
  estado().registrar({
    nombreCompleto: 'Ana López',
    dni: '35123456',
    telefono: '1123456789',
    email: 'ana@gmail.com',
    moto: conMoto ? { marca: 'Honda', modelo: 'Wave 110', anio: 2020, patente: 'A123BCD' } : null,
    terminos: { version: 1, aceptadosEn: '2026-12-10T15:30:00.000Z' },
  });
  const yo = estado().yo;
  if (!yo) throw new Error('El registro no creó el perfil');
  return yo;
}

beforeEach(() => {
  estado().cerrarSesion();
});

it('mantiene los guardados privados, sin duplicados y del más reciente al más antiguo', async () => {
  registrar();
  const [a, b] = estado().publicaciones;
  await estado().marcarGuardado(a.id, true);
  await estado().marcarGuardado(b.id, true);
  await estado().marcarGuardado(a.id, true);
  expect(estado().guardados).toEqual([b.id, a.id]);
  expect(estadoParaGuardar(estado(), true).guardados).toBeNull();
  expect(estadoParaGuardar(estado(), false).guardados).toEqual([b.id, a.id]);
  await estado().marcarGuardado(b.id, false);
  expect(estado().guardados).toEqual([a.id]);
  registrar();
  expect(estado().guardados).toEqual([]);
});

it('permite compartir una ruta con texto pero no mezclarla con fotos ni al citarla', async () => {
  registrar();
  const puntos = [{ latitude: -34, longitude: -58 }, { latitude: -35, longitude: -59 }];
  const ruta = armarRutaCompartida('recorrida', puntos, [], 120000, 7200);
  const antes = estado().publicaciones.length;
  await expect(estado().publicar('Con foto', ['foto.jpg'], ruta)).rejects.toThrow('ruta o fotos');
  await estado().publicar('Salida', [], ruta);
  const original = estado().publicaciones[0];
  expect(original.ruta).toEqual(ruta);
  await expect(estado().compartir(original.id, 'Cita', ['foto.jpg'])).rejects.toThrow('citar');
  await estado().compartir(original.id, 'Nos sumamos');
  expect(estado().publicaciones).toHaveLength(antes + 2);
});

describe('registro y sesión', () => {
  it('crea el perfil y carga la comunidad de prueba', () => {
    const yo = registrar();
    expect(yo.nombreCompleto).toBe('Ana López');
    expect(yo.terminos).toEqual({ version: 1, aceptadosEn: '2026-12-10T15:30:00.000Z' });
    expect(estado().publicaciones.length).toBeGreaterThan(0);
    expect(estado().chats.every((c) => c.miembros.includes(yo.id))).toBe(true);
  });

  it('el perfil público no expone DNI ni patente', () => {
    const publico = perfilPublicoDe(registrar());
    expect(publico).not.toHaveProperty('dni');
    expect(publico).not.toHaveProperty('telefono');
    expect(publico).not.toHaveProperty('email');
    expect(publico).not.toHaveProperty('terminos');
    expect(publico.moto).toEqual({ marca: 'Honda', modelo: 'Wave 110', anio: 2020 });
  });

  it('iniciar sesión con la misma cuenta conserva los datos; con otra, arranca de cero', () => {
    const yo = registrar();
    estado().publicar('Hola');
    const cantidad = estado().publicaciones.length;

    estado().iniciarSesion({ ...yo, telefono: '3511234567' });
    expect(estado().yo?.telefono).toBe('3511234567');
    expect(estado().publicaciones).toHaveLength(cantidad);

    estado().iniciarSesion({ ...yo, id: 'otra-cuenta' });
    expect(estado().yo?.id).toBe('otra-cuenta');
    expect(estado().publicaciones.some((p) => p.texto === 'Hola')).toBe(false);
    expect(estado().chats.every((c) => c.miembros.includes('otra-cuenta'))).toBe(true);
  });

  it('cerrar sesión borra todo', () => {
    registrar();
    estado().cerrarSesion();
    expect(estado().yo).toBeNull();
    expect(estado().publicaciones).toEqual([]);
  });
});

describe('muro', () => {
  it('elimina solo la publicación propia y sus compartidas', async () => {
    registrar();
    const ajena = estado().publicaciones[0];
    await expect(estado().eliminarPublicacion(ajena.id)).rejects.toThrow();
    await estado().publicar('Para eliminar');
    const propia = estado().publicaciones[0];
    estado().recibirPublicaciones([propia, ajena, { ...ajena, id: 'repost', repostDe: propia.id }]);
    await estado().eliminarPublicacion(propia.id);
    expect(estado().publicaciones).toEqual([ajena]);
  });

  it('oculta publicaciones y chats al recibir un bloqueo y no los restaura desde caché', async () => {
    registrar();
    const posts = estado().publicaciones;
    const autor = posts[0].autorId;
    const chat = await estado().abrirChatDirecto(autor);
    const chats = estado().chats;
    estado().recibirBloqueos([autor]);
    estado().recibirPublicaciones(posts);
    estado().recibirChats(chats);
    expect(estado().publicaciones.some((p) => p.autorId === autor)).toBe(false);
    expect(estado().chats.some((c) => c.id === chat)).toBe(false);
    await expect(estado().abrirChatDirecto(autor)).rejects.toThrow();
    await expect(estado().enviarMensaje(chat, 'Hola')).rejects.toThrow();
  });
  it('publica, da me gusta y lo quita', () => {
    const yo = registrar();
    estado().publicar('  Hola comunidad  ');
    const [nueva] = estado().publicaciones;
    expect(nueva).toMatchObject({ autorId: yo.id, texto: 'Hola comunidad' });

    estado().alternarMeGusta(nueva.id);
    expect(estado().publicaciones[0].meGusta).toEqual([yo.id]);
    estado().alternarMeGusta(nueva.id);
    expect(estado().publicaciones[0].meGusta).toEqual([]);
  });

  it('ignora publicaciones vacías', () => {
    registrar();
    const antes = estado().publicaciones.length;
    estado().publicar('   ');
    expect(estado().publicaciones).toHaveLength(antes);
  });

  it('comenta una publicación', () => {
    registrar();
    estado().comentar('p-2', 'Una 110 para arrancar');
    const p2 = estado().publicaciones.find((p) => p.id === 'p-2');
    expect(p2?.comentarios.at(-1)?.texto).toBe('Una 110 para arrancar');
  });

  it('compartir un repost comparte la publicación original', () => {
    registrar();
    // p-4 es un repost de p-3 en los datos de prueba.
    estado().compartir('p-4');
    expect(estado().publicaciones[0].repostDe).toBe('p-3');
  });
  it('guarda el texto de la cita junto a la referencia a la original', async () => {
    registrar();
    await estado().compartir('p-4', '  Mi opinión  ');
    expect(estado().publicaciones[0]).toMatchObject({ texto: 'Mi opinión', repostDe: 'p-3' });
    await expect(estado().compartir('p-3', '  ')).rejects.toThrow();
  });
});

describe('amistades', () => {
  it('acepta una solicitud recibida', () => {
    const yo = registrar();
    const recibida = estado().solicitudes.find((s) => s.paraId === yo.id);
    expect(recibida).toBeDefined();
    estado().aceptarSolicitud(recibida!.id);
    expect(estado().amigos).toContain(recibida!.deId);
    expect(estado().solicitudes.find((s) => s.id === recibida!.id)).toBeUndefined();
  });

  it('no duplica solicitudes ni se la manda a amigos', () => {
    registrar();
    estado().enviarSolicitud('u-martin');
    estado().enviarSolicitud('u-martin');
    estado().enviarSolicitud('u-lucia'); // ya es amiga
    expect(estado().solicitudes.filter((s) => s.paraId === 'u-martin')).toHaveLength(1);
    expect(estado().solicitudes.some((s) => s.paraId === 'u-lucia')).toBe(false);
  });
});

describe('chats y grupos', () => {
  it('reutiliza el chat directo existente', async () => {
    registrar();
    expect(await estado().abrirChatDirecto('u-lucia')).toBe('ch-lucia');
    const nuevo = await estado().abrirChatDirecto('u-martin');
    expect(await estado().abrirChatDirecto('u-martin')).toBe(nuevo);
  });

  it('crea un grupo con la persona registrada incluida', async () => {
    const yo = registrar();
    const id = await estado().crearGrupo(' Salida del sábado ', ['u-lucia', 'u-diego']);
    const grupo = estado().chats.find((c) => c.id === id);
    expect(grupo).toMatchObject({ tipo: 'grupo', nombre: 'Salida del sábado' });
    expect(grupo?.miembros).toEqual([yo.id, 'u-lucia', 'u-diego']);
  });

  it('envía mensajes', async () => {
    registrar();
    await estado().enviarMensaje('ch-lucia', '¡Sí, voy!');
    const chat = estado().chats.find((c) => c.id === 'ch-lucia');
    expect(chat?.mensajes.at(-1)?.texto).toBe('¡Sí, voy!');
  });

  it('guarda la referencia estructurada de una respuesta a historia en demo', async () => {
    registrar();
    await estado().enviarMensaje('ch-lucia', ' ¡Buena foto! ', 'historia-1');
    expect(
      estado()
        .chats.find((c) => c.id === 'ch-lucia')
        ?.mensajes.at(-1),
    ).toMatchObject({
      texto: '¡Buena foto!',
      historiaId: 'historia-1',
    });
  });
});

describe('viajes y envíos', () => {
  it('crea y cancela un pedido propio', async () => {
    registrar(false);
    const id = await estado().crearPedido({
      tipo: 'paquete',
      origen: 'Centro',
      destino: 'Nueva Córdoba',
      detalle: 'Sobre',
      precioOfrecido: 3000,
    });
    expect(estado().pedidos[0]).toMatchObject({ id, estado: 'buscando' });
    await estado().cancelarPedido(id);
    expect(estado().pedidos[0].estado).toBe('cancelado');
  });

  it('solo quien tiene moto puede aceptar un pedido', async () => {
    registrar(false);
    await estado().aceptarPedido('pd-1');
    expect(estado().pedidos.find((p) => p.id === 'pd-1')?.estado).toBe('buscando');

    estado().actualizarMoto({ marca: 'Honda', modelo: 'Wave 110', anio: 2020, patente: '123ABC' });
    await estado().aceptarPedido('pd-1');
    const pedido = estado().pedidos.find((p) => p.id === 'pd-1');
    expect(pedido).toMatchObject({ estado: 'aceptado', conductorId: estado().yo?.id });
  });

  it('solo quien lleva el pedido lo termina, y solo si estaba aceptado', async () => {
    registrar(false);
    await estado().terminarPedido('pd-1');
    expect(estado().pedidos.find((p) => p.id === 'pd-1')?.estado).toBe('buscando');

    estado().actualizarMoto({ marca: 'Honda', modelo: 'Wave 110', anio: 2020, patente: '123ABC' });
    await estado().aceptarPedido('pd-1');
    await estado().terminarPedido('pd-1');
    expect(estado().pedidos.find((p) => p.id === 'pd-1')?.estado).toBe('terminado');
  });
});

describe('market', () => {
  const datos = {
    titulo: 'Casco rebatible',
    precio: 120_000,
    categoria: 'Indumentaria' as const,
    estado: 'Usado' as const,
    descripcion: '',
    ubicacion: 'Rosario',
  };

  it('publica con las fotos en el orden elegido', async () => {
    registrar();
    const id = await estado().publicarArticulo({
      ...datos,
      fotos: ['motoya-foto:b.jpg', 'motoya-foto:a.jpg'],
    });
    const articulo = estado().articulos.find((a) => a.id === id);
    expect(articulo?.fotos).toEqual(['motoya-foto:b.jpg', 'motoya-foto:a.jpg']);
    expect(estado().articulos[0].id).toBe(id);
  });

  it('no deja publicar sin al menos una foto', async () => {
    registrar();
    const antes = estado().articulos.length;
    await expect(estado().publicarArticulo({ ...datos, fotos: [] })).rejects.toThrow(
      'Sumá al menos una foto.',
    );
    expect(estado().articulos).toHaveLength(antes);
  });

  it('el vendedor edita su artículo sin cambiar id, vendedor ni fecha', async () => {
    registrar();
    const id = await estado().publicarArticulo({ ...datos, fotos: ['motoya-foto:a.jpg'] });
    const antes = estado().articulos.find((a) => a.id === id);
    const cambios = {
      ...datos,
      titulo: 'Casco nuevo',
      precio: 99_000,
      fotos: ['motoya-foto:b.jpg'],
    };
    expect(await estado().editarArticulo(id, cambios)).toBe(true);
    const despues = estado().articulos.find((a) => a.id === id);
    expect(despues).toMatchObject({
      id,
      vendedorId: antes?.vendedorId,
      creadoEn: antes?.creadoEn,
      titulo: 'Casco nuevo',
      precio: 99_000,
      fotos: ['motoya-foto:b.jpg'],
    });
  });

  it('al bajar el precio guarda el anterior, y al volver a subirlo lo saca', async () => {
    registrar();
    const fotos = ['motoya-foto:a.jpg'];
    const id = await estado().publicarArticulo({ ...datos, fotos });
    const articulo = () => estado().articulos.find((a) => a.id === id);
    await estado().editarArticulo(id, { ...datos, precio: 100_000, fotos });
    expect(articulo()?.precioAnterior).toBe(120_000);
    await estado().editarArticulo(id, { ...datos, precio: 90_000, fotos });
    expect(articulo()?.precioAnterior).toBe(120_000);
    await estado().editarArticulo(id, { ...datos, precio: 120_000, fotos });
    expect(articulo()).not.toHaveProperty('precioAnterior');
  });

  it('no se edita sin fotos, si es ajeno o si ya se vendió', async () => {
    registrar();
    const id = await estado().publicarArticulo({ ...datos, fotos: ['motoya-foto:a.jpg'] });
    await expect(estado().editarArticulo(id, { ...datos, fotos: [] })).rejects.toThrow();
    const ajeno = estado().articulos.find((a) => a.vendedorId !== estado().yo?.id);
    if (!ajeno) throw new Error('La semilla no trae artículos ajenos');
    expect(await estado().editarArticulo(ajeno.id, { ...datos, fotos: ['x'] })).toBe(false);
    expect(estado().articulos.find((a) => a.id === ajeno.id)?.titulo).toBe(ajeno.titulo);
    await estado().marcarVendido(id);
    expect(await estado().editarArticulo(id, { ...datos, titulo: 'Otro', fotos: ['x'] })).toBe(
      false,
    );
    expect(estado().articulos.find((a) => a.id === id)?.titulo).toBe(datos.titulo);
  });

  it('el vendedor borra su artículo y recibe sus fotos para borrarlas', async () => {
    registrar();
    const id = await estado().publicarArticulo({ ...datos, fotos: ['motoya-foto:a.jpg'] });
    expect((await estado().borrarArticulo(id))?.fotos).toEqual(['motoya-foto:a.jpg']);
    expect(estado().articulos.some((a) => a.id === id)).toBe(false);
    expect(await estado().borrarArticulo(id)).toBeNull();
  });

  it('nadie más puede borrar un artículo ajeno', async () => {
    registrar();
    const ajeno = estado().articulos.find((a) => a.vendedorId !== estado().yo?.id);
    if (!ajeno) throw new Error('La semilla no trae artículos ajenos');
    expect(await estado().borrarArticulo(ajeno.id)).toBeNull();
    expect(estado().articulos.some((a) => a.id === ajeno.id)).toBe(true);
  });

  it('el vendedor lo marca como vendido y lo puede deshacer', async () => {
    registrar();
    const id = await estado().publicarArticulo({ ...datos, fotos: ['motoya-foto:a.jpg'] });
    await estado().marcarVendido(id);
    const vendidoEn = estado().articulos.find((a) => a.id === id)?.vendidoEn;
    expect(vendidoEn).toBeDefined();
    // Marcarlo otra vez no corre los 10 minutos.
    await estado().marcarVendido(id);
    expect(estado().articulos.find((a) => a.id === id)?.vendidoEn).toBe(vendidoEn);
    await estado().desmarcarVendido(id);
    expect(estado().articulos.find((a) => a.id === id)?.vendidoEn).toBeUndefined();
  });

  it('nadie más puede marcar como vendido un artículo ajeno', async () => {
    registrar();
    const ajeno = estado().articulos.find((a) => a.vendedorId !== estado().yo?.id);
    if (!ajeno) throw new Error('La semilla no trae artículos ajenos');
    await estado().marcarVendido(ajeno.id);
    expect(estado().articulos.find((a) => a.id === ajeno.id)?.vendidoEn).toBeUndefined();
  });

  it('a los 10 minutos de vendido se borra y devuelve sus fotos', async () => {
    registrar();
    const id = await estado().publicarArticulo({ ...datos, fotos: ['motoya-foto:a.jpg'] });
    await estado().marcarVendido(id);
    const vendidoEn = Date.parse(estado().articulos.find((a) => a.id === id)?.vendidoEn ?? '');
    expect(estado().quitarVendidos(vendidoEn + 9 * 60 * 1000)).toEqual([]);
    expect(estado().articulos.some((a) => a.id === id)).toBe(true);
    const quitados = estado().quitarVendidos(vendidoEn + 10 * 60 * 1000);
    expect(quitados.map((a) => a.fotos)).toEqual([['motoya-foto:a.jpg']]);
    expect(estado().articulos.some((a) => a.id === id)).toBe(false);
  });

  it('no deja publicar más de 10 fotos', async () => {
    registrar();
    const fotos = Array.from({ length: 11 }, (_, i) => `motoya-foto:f${i}.jpg`);
    await expect(estado().publicarArticulo({ ...datos, fotos })).rejects.toThrow();
  });
});

describe('migración del estado guardado', () => {
  it('la v1 vuelve a empezar', () => {
    expect(migrarEstado({ yo: { id: 'x' } }, 1)).toMatchObject({ yo: null, articulos: [] });
  });

  it('la v2 deja los artículos guardados sin fotos y conserva lo demás', () => {
    const guardado = { usuarios: { u: 1 }, articulos: [{ id: 'a-1', titulo: 'Wave' }] };
    expect(migrarEstado(guardado, 2)).toEqual({
      usuarios: { u: 1 },
      articulos: [{ id: 'a-1', titulo: 'Wave', fotos: [] }],
    });
  });

  it('la v3 deja el perfil propio sin aceptación de términos (no se inventa)', () => {
    const guardado = { yo: { id: 'u-1', nombreCompleto: 'Ana' }, articulos: [] };
    expect(migrarEstado(guardado, 3)).toEqual({
      yo: { id: 'u-1', nombreCompleto: 'Ana', terminos: null },
      articulos: [],
    });
    expect(migrarEstado({ yo: null }, 3)).toEqual({ yo: null });
  });

  it('desde la v2 aplica todos los pasos', () => {
    const guardado = { yo: { id: 'u-1' }, articulos: [{ id: 'a-1' }] };
    expect(migrarEstado(guardado, 2)).toEqual({
      yo: { id: 'u-1', terminos: null },
      articulos: [{ id: 'a-1', fotos: [] }],
    });
  });

  it('la v4 no cambia', () => {
    const guardado = { yo: null, articulos: [{ id: 'a-1', fotos: ['x'] }] };
    expect(migrarEstado(guardado, 4)).toBe(guardado);
  });
});

describe('perfiles públicos de Supabase', () => {
  const beto = { id: 'beto', nombreCompleto: 'Beto Ruiz', moto: null };

  it('pone los perfiles recibidos, sin el propio', () => {
    const yo = registrar();
    estado().recibirUsuarios([beto, perfilPublicoDe(yo)]);
    expect(estado().usuarios).toEqual({ beto });
    expect(estado().usuarios[yo.id]).toBeUndefined();
  });

  it('un perfil que ya no vino deja de estar', () => {
    registrar();
    estado().recibirUsuarios([beto]);
    estado().recibirUsuarios([]);
    expect(estado().usuarios.beto).toBeUndefined();
  });

  it('con Supabase no guarda en el teléfono nada de la comunidad', () => {
    const yo = registrar();
    estado().recibirUsuarios([beto]);
    const guardado = estadoParaGuardar(estado(), true);
    expect(guardado.yo).toEqual(yo);
    for (const tema of [
      'publicaciones',
      'articulos',
      'chats',
      'amigos',
      'solicitudes',
      'pedidos',
    ] as const) {
      expect(guardado[tema]).toEqual([]);
    }
    expect(guardado.usuarios).toEqual({});
    expect(estadoParaGuardar(estado(), false).usuarios.beto).toEqual(beto);
    expect(estadoParaGuardar(estado(), false).publicaciones.length).toBeGreaterThan(0);
  });
});

describe('publicaciones de Supabase', () => {
  it('pone las publicaciones recibidas', () => {
    registrar();
    const publicacion = {
      id: 'p9',
      autorId: 'beto',
      texto: 'Hola',
      creadaEn: '2026-12-10T00:00:00Z',
      meGusta: [],
      comentarios: [],
    };
    estado().recibirPublicaciones([publicacion]);
    expect(estado().publicaciones).toEqual([publicacion]);
  });
});

describe('amistades de Supabase', () => {
  it('con Supabase, una cuenta nueva arranca sin nada de la semilla', () => {
    const conSupabase = semillaDeLaCuenta('yo', true);
    expect(conSupabase).toEqual({
      usuarios: {},
      publicaciones: [],
      articulos: [],
      chats: [],
      amigos: [],
      solicitudes: [],
      pedidos: [],
    });
    expect(semillaDeLaCuenta('yo', false).amigos.length).toBeGreaterThan(0);
  });

  it('pone los amigos y las solicitudes recibidos', () => {
    const yo = registrar();
    const solicitud = { id: 's9', deId: 'beto', paraId: yo.id, creadaEn: '2026-12-10T00:00:00Z' };
    estado().recibirAmistades({ amigos: ['caro'], solicitudes: [solicitud] });
    expect(estado().amigos).toEqual(['caro']);
    expect(estado().solicitudes).toEqual([solicitud]);
  });
});

describe('chats de Supabase', () => {
  const mensaje = {
    id: 'm9',
    autorId: 'u-lucia',
    texto: 'Hola',
    enviadoEn: '2026-12-10T00:00:00Z',
  };

  it('suma un mensaje en vivo una sola vez', () => {
    registrar();
    estado().recibirMensaje('ch-lucia', mensaje);
    estado().recibirMensaje('ch-lucia', mensaje);
    const chat = estado().chats.find((c) => c.id === 'ch-lucia');
    expect(chat?.mensajes.filter((m) => m.id === 'm9')).toHaveLength(1);
  });

  it('pone los chats recibidos', () => {
    registrar();
    estado().recibirChats([]);
    expect(estado().chats).toEqual([]);
  });
});
