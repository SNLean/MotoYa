import { StyleSheet, Text, type StyleProp, type TextProps, type TextStyle } from 'react-native';

import { Fuentes, type ThemeColor } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';

type Props = Pick<TextProps, 'accessibilityRole'> & {
  /** Alto de la letra en puntos. */
  tamano?: number;
  /** Tinta sobre papel o tiza sobre asfalto (`text`); blanco sobre verde (`onPrimary`). Nunca lima. */
  color?: Extract<ThemeColor, 'text' | 'onPrimary'>;
  style?: StyleProp<TextStyle>;
};

/**
 * El logotipo: «motoya» en minúscula, todo junto, de un solo color, en Archivo
 * semiexpandida (docs/identidad-visual.md). Es texto, no una imagen.
 */
export function Logotipo({ tamano = 24, color = 'text', style, accessibilityRole }: Props) {
  const c = useTheme();
  return (
    <Text
      accessibilityLabel="MotoYa"
      accessibilityRole={accessibilityRole}
      style={[
        styles.logotipo,
        {
          color: c[color],
          fontSize: tamano,
          lineHeight: tamano * 1.15,
          letterSpacing: -0.04 * tamano,
        },
        style,
      ]}>
      motoya
    </Text>
  );
}

const styles = StyleSheet.create({
  logotipo: {
    fontFamily: Fuentes.marca,
    includeFontPadding: false,
  },
});
