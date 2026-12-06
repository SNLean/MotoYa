import { StyleSheet, Text, type TextProps } from 'react-native';

import { Fuentes, ThemeColor } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';

export type ThemedTextProps = TextProps & {
  type?:
    'default' | 'defaultBold' | 'title' | 'subtitle' | 'price' | 'small' | 'smallBold' | 'caption';
  themeColor?: ThemeColor;
};

export function ThemedText({ style, type = 'default', themeColor, ...rest }: ThemedTextProps) {
  const theme = useTheme();

  return <Text style={[{ color: theme[themeColor ?? 'text'] }, styles[type], style]} {...rest} />;
}

/** Escala de letra: ver docs/identidad-visual.md. El peso lo da `fontFamily`, nunca `fontWeight`. */
const styles = StyleSheet.create({
  title: {
    fontFamily: Fuentes.titulo,
    fontSize: 34,
    lineHeight: 36,
  },
  subtitle: {
    fontFamily: Fuentes.titulo,
    fontSize: 24,
    lineHeight: 28,
  },
  price: {
    fontFamily: Fuentes.titulo,
    fontSize: 20,
    lineHeight: 24,
    fontVariant: ['tabular-nums'],
  },
  default: {
    fontFamily: Fuentes.regular,
    fontSize: 16,
    lineHeight: 23,
  },
  defaultBold: {
    fontFamily: Fuentes.bold,
    fontSize: 16,
    lineHeight: 23,
  },
  small: {
    fontFamily: Fuentes.regular,
    fontSize: 14,
    lineHeight: 20,
  },
  smallBold: {
    fontFamily: Fuentes.semibold,
    fontSize: 14,
    lineHeight: 20,
  },
  caption: {
    fontFamily: Fuentes.semibold,
    fontSize: 13,
    lineHeight: 18,
  },
});
