import {
  ActivityIndicator,
  Pressable,
  StyleSheet,
  Text,
  View,
  type StyleProp,
  type ViewStyle,
} from 'react-native';
import Animated from 'react-native-reanimated';

import { Fuentes, Radius, Spacing } from '@/constants/theme';
import { usePresion } from '@/hooks/use-presion';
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
  enBarra?: boolean;
  /** Ubicación del botón (márgenes, flex, alineación). */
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
  enBarra = false,
  style,
}: Props) {
  const c = useTheme();
  const presion = usePresion();
  const colores: Record<Variante, { fondo: string; texto: string; borde: string }> = {
    primario: { fondo: c.primary, texto: c.onPrimary, borde: c.primary },
    secundario: { fondo: c.backgroundElement, texto: c.text, borde: c.backgroundElement },
    texto: { fondo: 'transparent', texto: c.primary, borde: 'transparent' },
    peligro: { fondo: c.backgroundElement, texto: c.danger, borde: c.backgroundElement },
  };
  const { fondo, texto, borde } = colores[variante];
  const inactivo = deshabilitado || cargando;

  return (
    <Animated.View style={[presion.estilo, style]}>
      <Pressable
        accessibilityRole="button"
        accessibilityState={{ disabled: inactivo, busy: cargando }}
        disabled={inactivo}
        onPress={onPress}
        onPressIn={presion.alApretar}
        onPressOut={presion.alSoltar}
        style={[
          styles.base,
          compacto && styles.compacto,
          enBarra && styles.accion,
          { backgroundColor: fondo, borderColor: borde },
          deshabilitado && styles.deshabilitado,
        ]}>
        <View style={[styles.contenido, enBarra && { gap: Spacing.one }]}>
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
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  base: {
    minHeight: 52,
    paddingHorizontal: Spacing.three,
    borderRadius: Radius.medium,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  compacto: {
    minHeight: 44,
  },
  accion: { paddingHorizontal: Spacing.one, minHeight: 44 },
  contenido: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.two,
  },
  texto: {
    fontFamily: Fuentes.bold,
    fontSize: 16,
  },
  textoCompacto: {
    fontSize: 14,
  },
  deshabilitado: {
    opacity: 0.45,
  },
});
