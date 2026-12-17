/**
 * Colores, letra y espaciados de MotoYa (modo claro y oscuro).
 * Los componentes leen la paleta con el hook `useTheme()`.
 * Las reglas de uso están en docs/identidad-visual.md.
 */

export const Colors = {
  light: {
    text: '#111827',
    textSecondary: '#5B6472',
    background: '#FFFFFF',
    card: '#FFFFFF',
    backgroundElement: '#F2F4F7',
    backgroundSelected: '#E4E7EC',
    border: '#E6E8EC',
    borderStrong: '#8A919C',
    primary: '#2563EB',
    onPrimary: '#FFFFFF',
    primarySoft: '#E8EFFF',
    onPrimarySoft: '#1D4ED8',
    /** Lo que pide atención: un azul claro de relleno, con `onAccent` encima. */
    accent: '#DCE7FF',
    onAccent: '#1E3A8A',
    danger: '#D92D20',
    /** Precio rebajado en el Market: el mismo rojo que `danger`, pedido por el dueño. */
    rebaja: '#D92D20',
    success: '#15803D',
  },
  dark: {
    text: '#F3F4F6',
    textSecondary: '#A1A8B5',
    background: '#0B0D12',
    card: '#12151C',
    backgroundElement: '#1B1F29',
    backgroundSelected: '#272C38',
    border: '#232834',
    borderStrong: '#6B7383',
    primary: '#6C9BFF',
    onPrimary: '#0B0D12',
    primarySoft: '#17233F',
    onPrimarySoft: '#A9C4FF',
    accent: '#22366B',
    onAccent: '#D3E0FF',
    danger: '#F97066',
    rebaja: '#F97066',
    success: '#4ADE80',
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
  small: 10,
  medium: 14,
  large: 22,
  pill: 999,
} as const;

export const MaxContentWidth = 720;
