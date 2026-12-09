/**
 * Colores, letra y espaciados de MotoYa (modo claro y oscuro).
 * Los componentes leen la paleta con el hook `useTheme()`.
 * Las reglas de uso están en docs/identidad-visual.md.
 */

export const Colors = {
  light: {
    text: '#18201B',
    textSecondary: '#56605A',
    background: '#F2EEE3',
    card: '#FBF8F0',
    backgroundElement: '#E8E2D2',
    backgroundSelected: '#DDD6C6',
    border: '#DDD6C6',
    borderStrong: '#7E867D',
    primary: '#0F6B45',
    onPrimary: '#FFFFFF',
    primarySoft: '#DFE8D8',
    onPrimarySoft: '#0B4F33',
    accent: '#C6EC3F',
    onAccent: '#18201B',
    danger: '#B42318',
    /** Precio rebajado en el Market: el mismo rojo que `danger`, pedido por el dueño. */
    rebaja: '#B42318',
    success: '#0F6B45',
  },
  dark: {
    text: '#EDE9DD',
    textSecondary: '#A3ABA2',
    background: '#141714',
    card: '#1E231F',
    backgroundElement: '#252B26',
    backgroundSelected: '#2E352F',
    border: '#2E352F',
    borderStrong: '#687169',
    primary: '#47C58C',
    onPrimary: '#141714',
    primarySoft: '#1F3A2B',
    onPrimarySoft: '#8FD9B4',
    accent: '#D4F25A',
    onAccent: '#141714',
    danger: '#F97066',
    rebaja: '#F97066',
    success: '#47C58C',
  },
} as const;

/**
 * Colores del mapa de la pestaña Mapa (docs/identidad-visual.md, Mapa), con el
 * aspecto de las apps de navegación (decisión docs/decisiones/0017): casi blanco,
 * con calles grises, parques menta y autopistas gris oscuro. Es siempre claro,
 * aunque el teléfono esté en oscuro. Lo que va encima (la ruta, el destino y tu
 * ubicación) sigue con la paleta clara de la app.
 */
export const ColoresDelMapa = {
  tierra: '#FAFDF9',
  campo: '#DDF7E3',
  parque: '#BEF3CA',
  agua: '#B5DEF5',
  edificio: '#EBEDEE',
  calle: '#D0D4D5',
  avenida: '#C1C8CA',
  autopista: '#8A929A',
  bordeDeAutopista: '#ADB5BD',
  flecha: '#A9B0B4',
  tren: '#C9CDD1',
  limite: '#A9AFB3',
  nombre: '#4C4E50',
  nombreDeBarrio: '#687981',
  nombreDeParque: '#0F6F41',
  nombreDeLugar: '#828484',
  halo: '#FFFFFF',
} as const;

export type Palette = { [K in keyof typeof Colors.light]: string };
export type ThemeColor = keyof Palette;

/**
 * Cortes de Archivo. En React Native cada corte es una familia aparte: el peso
 * se elige con `fontFamily`, no con `fontWeight` (en Android no elige el archivo).
 */
export const Fuentes = {
  regular: 'Archivo-Regular',
  semibold: 'Archivo-SemiBold',
  bold: 'Archivo-Bold',
  /** Angosta: solo títulos y precios. */
  titulo: 'ArchivoCondensed-ExtraBold',
  /** Ancha: solo el logotipo. */
  marca: 'ArchivoSemiExpanded-Black',
} as const;

export const Spacing = {
  half: 2,
  one: 4,
  two: 8,
  three: 16,
  four: 24,
  five: 32,
  six: 64,
} as const;

export const Radius = {
  small: 8,
  medium: 12,
  large: 20,
  pill: 999,
} as const;

export const MaxContentWidth = 720;
