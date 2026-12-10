/**
 * Datos de prueba para recorrer la app sin backend.
 * Se generan al registrarse, con fechas relativas al momento de registro.
 */
import type {
  Articulo,
  Chat,
  Id,
  Pedido,
  PerfilPublico,
  Publicacion,
  SolicitudAmistad,
} from '@/types/models';

export type DatosComunidad = {
  usuarios: Record<Id, PerfilPublico>;
  publicaciones: Publicacion[];
  articulos: Articulo[];
  chats: Chat[];
  amigos: Id[];
  solicitudes: SolicitudAmistad[];
  pedidos: Pedido[];
};

const USUARIOS: PerfilPublico[] = [
  {
    id: 'u-lucia',
    nombreCompleto: 'Lucía Fernández',
    ciudad: 'Córdoba',
    bio: 'Enduro los fines de semana. Siempre lista para una rodada por las Sierras.',
    moto: { marca: 'Honda', modelo: 'XR 150L', anio: 2021 },
  },
  {
    id: 'u-martin',
    nombreCompleto: 'Martín Gómez',
    ciudad: 'Rosario',
    bio: 'Mecánico de motos hace 12 años. Pregunten sin miedo.',
    moto: { marca: 'Yamaha', modelo: 'FZ 25', anio: 2019 },
  },
  {
    id: 'u-sofia',
    nombreCompleto: 'Sofía Romero',
    ciudad: 'CABA',
    bio: 'Todavía sin moto, juntando para la primera.',
    moto: null,
  },
  {
    id: 'u-diego',
    nombreCompleto: 'Diego Herrera',
    ciudad: 'Mendoza',
    bio: 'Viajes largos por la 40.',
    moto: { marca: 'Royal Enfield', modelo: 'Himalayan', anio: 2023 },
  },
  {
    id: 'u-valentina',
    nombreCompleto: 'Valentina Ríos',
    ciudad: 'La Plata',
    bio: 'Reparto en moto de lunes a viernes.',
    moto: { marca: 'Bajaj', modelo: 'Rouser NS 200', anio: 2020 },
  },
  {
    id: 'u-joaquin',
    nombreCompleto: 'Joaquín Paz',
    ciudad: 'Córdoba',
    moto: { marca: 'Motomel', modelo: 'Skua 250', anio: 2022 },
  },
  {
    id: 'u-camila',
    nombreCompleto: 'Camila Sosa',
    ciudad: 'CABA',
    bio: 'Uso MotoYa para mandar paquetes de mi emprendimiento.',
    moto: null,
  },
];

export function crearSemilla(miId: Id, ahora: number = Date.now()): DatosComunidad {
  const hace = (minutos: number) => new Date(ahora - minutos * 60_000).toISOString();

  const publicaciones: Publicacion[] = [
    {
      id: 'p-1',
      autorId: 'u-lucia',
      texto:
        'Domingo rodada a Los Gigantes 🏔️ Salimos 8:30 desde la YPF de Tanti. Ritmo tranqui, se suman todas las cilindradas.',
      creadaEn: hace(25),
      meGusta: ['u-joaquin', 'u-diego', 'u-martin'],
      comentarios: [
        { id: 'c-1', autorId: 'u-joaquin', texto: '¡Me prendo! Llevo termo.', creadoEn: hace(20) },
        {
          id: 'c-2',
          autorId: 'u-diego',
          texto: 'Esta vez no llego, pásenla bien.',
          creadoEn: hace(12),
        },
      ],
    },
    {
      id: 'p-2',
      autorId: 'u-sofia',
      texto:
        'Quiero comprar mi primera moto para ir al laburo (unos 15 km por día). ¿Qué me recomiendan? ¿110 o directo 150?',
      creadaEn: hace(80),
      meGusta: ['u-camila'],
      comentarios: [
        {
          id: 'c-3',
          autorId: 'u-martin',
          texto:
            'Para ciudad una 110 te sobra. Si vas a salir a ruta, 150. Fijate que tenga service cerca.',
          creadoEn: hace(60),
        },
      ],
    },
    {
      id: 'p-3',
      autorId: 'u-martin',
      texto:
        'Recordatorio de temporada: revisen la tensión de la cadena cada 500 km. Floja se come el kit de transmisión en nada.',
      creadaEn: hace(60 * 5),
      meGusta: ['u-lucia', 'u-valentina', 'u-diego', 'u-joaquin', miId],
      comentarios: [],
    },
    {
      id: 'p-4',
      autorId: 'u-valentina',
      texto: 'Esto lo tiene que leer todo el mundo 👇',
      creadaEn: hace(60 * 4),
      meGusta: [],
      comentarios: [],
      repostDe: 'p-3',
    },
    {
      id: 'p-5',
      autorId: 'u-diego',
      texto: 'Uspallata → Villavicencio, 1.200 curvas y ni un auto. La 40 nunca falla.',
      creadaEn: hace(60 * 26),
      meGusta: ['u-lucia'],
      comentarios: [
        {
          id: 'c-4',
          autorId: 'u-lucia',
          texto: '¡Qué envidia! Algún día la hacemos juntos.',
          creadoEn: hace(60 * 25),
        },
      ],
    },
  ];

  const articulos: Articulo[] = [
    {
      id: 'a-1',
      vendedorId: 'u-joaquin',
      titulo: 'Honda Wave 110 S',
      precio: 1_850_000,
      categoria: 'Motos',
      estado: 'Usado',
      descripcion: 'Modelo 2018, 32.000 km. Papeles al día, service recién hecho. Ideal ciudad.',
      ubicacion: 'Córdoba',
      fotos: [],
      creadoEn: hace(60 * 3),
    },
    {
      id: 'a-2',
      vendedorId: 'u-martin',
      titulo: 'Kit de transmisión FZ 16/25',
      precio: 85_000,
      categoria: 'Repuestos',
      estado: 'Nuevo',
      descripcion: 'Corona, piñón y cadena reforzada. Te lo coloco en el taller si querés.',
      ubicacion: 'Rosario',
      fotos: [],
      creadoEn: hace(60 * 8),
    },
    {
      id: 'a-3',
      vendedorId: 'u-lucia',
      titulo: 'Casco LS2 rebatible talle M',
      precio: 160_000,
      categoria: 'Indumentaria',
      estado: 'Usado',
      descripcion: 'Un año de uso, sin golpes. Incluye visor oscuro de regalo.',
      ubicacion: 'Córdoba',
      fotos: [],
      creadoEn: hace(60 * 20),
    },
    {
      id: 'a-4',
      vendedorId: 'u-diego',
      titulo: 'Baúl trasero 45 L con base',
      precio: 70_000,
      categoria: 'Accesorios',
      estado: 'Usado',
      descripcion: 'Entran dos cascos. Tiene llave y base universal.',
      ubicacion: 'Mendoza',
      fotos: [],
      creadoEn: hace(60 * 30),
    },
    {
      id: 'a-5',
      vendedorId: 'u-valentina',
      titulo: 'Campera con protecciones',
      precio: 120_000,
      categoria: 'Indumentaria',
      estado: 'Nuevo',
      descripcion: 'Talle L, protecciones en codos, hombros y espalda. Sin uso.',
      ubicacion: 'La Plata',
      fotos: [],
      creadoEn: hace(60 * 48),
    },
    {
      id: 'a-6',
      vendedorId: 'u-martin',
      titulo: 'Cubierta trasera 130/70-17',
      precio: 95_000,
      categoria: 'Repuestos',
      estado: 'Nuevo',
      descripcion: 'Uso mixto, buena para lluvia.',
      ubicacion: 'Rosario',
      fotos: [],
      creadoEn: hace(60 * 72),
    },
  ];

  const chats: Chat[] = [
    {
      id: 'ch-lucia',
      tipo: 'directo',
      miembros: [miId, 'u-lucia'],
      mensajes: [
        {
          id: 'm-1',
          autorId: 'u-lucia',
          texto: '¡Hola! Vi que te sumaste a MotoYa 🙌',
          enviadoEn: hace(50),
        },
        {
          id: 'm-2',
          autorId: 'u-lucia',
          texto: '¿Venís a la rodada del domingo?',
          enviadoEn: hace(49),
        },
      ],
    },
    {
      id: 'ch-sierras',
      tipo: 'grupo',
      nombre: 'Rodada Sierras Chicas',
      miembros: [miId, 'u-lucia', 'u-joaquin', 'u-diego'],
      mensajes: [
        {
          id: 'm-3',
          autorId: 'u-joaquin',
          texto: 'Confirmado el domingo, ¿no?',
          enviadoEn: hace(90),
        },
        {
          id: 'm-4',
          autorId: 'u-lucia',
          texto: 'Sí, 8:30 en la YPF de Tanti.',
          enviadoEn: hace(85),
        },
        {
          id: 'm-5',
          autorId: 'u-diego',
          texto: 'Yo esta vez paso, ¡saquen fotos!',
          enviadoEn: hace(30),
        },
      ],
    },
  ];

  const solicitudes: SolicitudAmistad[] = [
    { id: 's-1', deId: 'u-valentina', paraId: miId, creadaEn: hace(15) },
  ];

  const pedidos: Pedido[] = [
    {
      id: 'pd-1',
      tipo: 'viaje',
      solicitanteId: 'u-sofia',
      origen: 'Palermo, CABA',
      destino: 'Belgrano, CABA',
      detalle: 'Tengo casco propio.',
      precioOfrecido: 4_500,
      estado: 'buscando',
      creadoEn: hace(6),
    },
    {
      id: 'pd-2',
      tipo: 'paquete',
      solicitanteId: 'u-camila',
      origen: 'Caballito, CABA',
      destino: 'Almagro, CABA',
      detalle: 'Caja chica de 2 kg (velas artesanales).',
      precioOfrecido: 3_200,
      estado: 'buscando',
      creadoEn: hace(18),
    },
  ];

  return {
    usuarios: usuariosDePrueba(),
    publicaciones,
    articulos,
    chats,
    amigos: ['u-lucia', 'u-joaquin', 'u-diego'],
    solicitudes,
    pedidos,
  };
}

/** Las personas de la comunidad de prueba (siempre las mismas, sin fechas). */
export function usuariosDePrueba(): Record<Id, PerfilPublico> {
  return Object.fromEntries(USUARIOS.map((usuario) => [usuario.id, usuario]));
}
