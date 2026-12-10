import { useEffect } from 'react';
import { Pressable, StyleSheet } from 'react-native';
import Animated from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { ThemedText } from '@/components/themed-text';
import { MaxContentWidth, Radius, Spacing } from '@/constants/theme';
import { APARECE_ERROR, DESAPARECE } from '@/constants/movimiento';
import { useTheme } from '@/hooks/use-theme';
import { cerrarAviso, useAviso } from '@/lib/avisos';

const A_LA_VISTA_MS = 5000;

/** El error de la última acción, arriba de la pantalla. Se va solo o al tocarlo. */
export function AvisoDeError() {
  const c = useTheme();
  const insets = useSafeAreaInsets();
  const mensaje = useAviso((s) => s.mensaje);

  useEffect(() => {
    if (!mensaje) return;
    const espera = setTimeout(cerrarAviso, A_LA_VISTA_MS);
    return () => clearTimeout(espera);
  }, [mensaje]);

  if (!mensaje) return null;
  return (
    <Animated.View
      entering={APARECE_ERROR}
      exiting={DESAPARECE}
      style={[styles.contenedor, { top: insets.top + Spacing.two }]}>
      <Pressable
        onPress={cerrarAviso}
        accessibilityRole="alert"
        accessibilityLiveRegion="assertive"
        accessibilityHint="Tocá para cerrar"
        style={[styles.aviso, { backgroundColor: c.card, borderColor: c.danger }]}>
        <ThemedText themeColor="danger">{mensaje}</ThemedText>
      </Pressable>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  contenedor: {
    position: 'absolute',
    left: Spacing.three,
    right: Spacing.three,
    alignItems: 'center',
  },
  aviso: {
    width: '100%',
    maxWidth: MaxContentWidth,
    borderWidth: 1,
    borderRadius: Radius.medium,
    paddingHorizontal: Spacing.three,
    paddingVertical: Spacing.two,
  },
});
