/**
 * Colores y espaciados de MotoYa (modo claro y oscuro).
 * Los componentes leen la paleta con el hook `useTheme()`.
 */

export const Colors = {
  light: {
    text: '#1C1917',
    textSecondary: '#57534E',
    background: '#F5F5F4',
    card: '#FFFFFF',
    backgroundElement: '#EFEDEB',
    backgroundSelected: '#E7E5E4',
    border: '#E2DFDC',
    primary: '#C2410C',
    onPrimary: '#FFFFFF',
    primarySoft: '#FFEDD5',
    onPrimarySoft: '#9A3412',
    danger: '#B91C1C',
    success: '#15803D',
  },
  dark: {
    text: '#FAFAF9',
    textSecondary: '#A8A29E',
    background: '#0C0A09',
    card: '#1C1917',
    backgroundElement: '#292524',
    backgroundSelected: '#44403C',
    border: '#33302D',
    primary: '#FB923C',
    onPrimary: '#1C1917',
    primarySoft: '#431407',
    onPrimarySoft: '#FDBA74',
    danger: '#F87171',
    success: '#4ADE80',
  },
} as const;

export type Palette = { [K in keyof typeof Colors.light]: string };
export type ThemeColor = keyof Palette;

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
