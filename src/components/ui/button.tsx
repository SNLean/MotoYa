import {
  ActivityIndicator,
  Pressable,
  StyleSheet,
  Text,
  View,
  type StyleProp,
  type ViewStyle,
} from 'react-native';

import { Radius, Spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';

import { Icon, type NombreIcono } from './icon';

type Variante = 'primario' | 'secundario' | 'texto' | 'peligro';

type Props = {
  titulo: string;
  onPress: () => void;
  variante?: Variante;
  icono?: NombreIcono;
  deshabilitado?: boolean;
  /** Muestra una ruedita y no deja tocar el botón mientras espera. */
  cargando?: boolean;
  compacto?: boolean;
  style?: StyleProp<ViewStyle>;
};

export function Button({
  titulo,
  onPress,
  variante = 'primario',
  icono,
  deshabilitado = false,
  cargando = false,
  compacto = false,
  style,
}: Props) {
  const c = useTheme();
  const colores: Record<Variante, { fondo: string; texto: string; borde: string }> = {
    primario: { fondo: c.primary, texto: c.onPrimary, borde: c.primary },
    secundario: { fondo: c.card, texto: c.text, borde: c.border },
    texto: { fondo: 'transparent', texto: c.primary, borde: 'transparent' },
    peligro: { fondo: 'transparent', texto: c.danger, borde: c.border },
  };
  const { fondo, texto, borde } = colores[variante];

  return (
    <Pressable
      accessibilityRole="button"
      accessibilityState={{ disabled: deshabilitado || cargando, busy: cargando }}
      disabled={deshabilitado || cargando}
      onPress={onPress}
      style={({ pressed }) => [
        styles.base,
        compacto && styles.compacto,
        { backgroundColor: fondo, borderColor: borde },
        pressed && styles.presionado,
        deshabilitado && styles.deshabilitado,
        style,
      ]}>
      <View style={styles.contenido}>
        {cargando ? (
          <ActivityIndicator color={texto} size="small" />
        ) : icono ? (
          <Icon nombre={icono} color={texto} size={compacto ? 16 : 20} />
        ) : null}
        <Text style={[styles.texto, compacto && styles.textoCompacto, { color: texto }]}>
          {titulo}
        </Text>
      </View>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  base: {
    minHeight: 50,
    paddingHorizontal: Spacing.four,
    borderRadius: Radius.medium,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  compacto: {
    minHeight: 36,
    paddingHorizontal: Spacing.three,
    borderRadius: Radius.small,
  },
  contenido: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.two,
  },
  texto: {
    fontSize: 16,
    fontWeight: 700,
  },
  textoCompacto: {
    fontSize: 14,
  },
  presionado: {
    opacity: 0.8,
  },
  deshabilitado: {
    opacity: 0.45,
  },
});
