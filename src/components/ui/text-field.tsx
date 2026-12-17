import { useState } from 'react';
import {
  Platform,
  StyleSheet,
  TextInput,
  View,
  type TextInputProps,
  type TextStyle,
} from 'react-native';
import Animated from 'react-native-reanimated';

import { ThemedText } from '@/components/themed-text';
import { APARECE_ERROR } from '@/constants/movimiento';
import { Fuentes, Radius, Spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';

type Props = TextInputProps & {
  etiqueta: string;
  error?: string;
  ayuda?: string;
};

export function TextField({
  etiqueta,
  error,
  ayuda,
  style,
  multiline,
  onFocus,
  onBlur,
  ...props
}: Props) {
  const c = useTheme();
  const [conFoco, setConFoco] = useState(false);
  // El borde se distingue del fondo (3:1 o más); con foco pasa a verde y con error a rojo.
  // El foco además engrosa el borde, así se ve también cuando el campo tiene un error.
  const borde = error ? c.danger : conFoco ? c.primary : c.border;

  return (
    <View style={styles.contenedor}>
      <ThemedText type="smallBold">{etiqueta}</ThemedText>
      <TextInput
        accessibilityLabel={etiqueta}
        placeholderTextColor={c.textSecondary}
        multiline={multiline}
        onFocus={(e) => {
          setConFoco(true);
          onFocus?.(e);
        }}
        onBlur={(e) => {
          setConFoco(false);
          onBlur?.(e);
        }}
        style={[
          styles.input,
          multiline && styles.multilinea,
          conFoco && styles.conFoco,
          SIN_CONTORNO,
          {
            color: c.text,
            backgroundColor: conFoco ? c.card : c.backgroundElement,
            borderColor: borde,
          },
          style,
        ]}
        {...props}
      />
      {/* El error se suma a la ayuda en vez de taparla: el aviso de privacidad no se pierde. */}
      {error ? (
        <Animated.View entering={APARECE_ERROR}>
          <ThemedText type="caption" themeColor="danger" accessibilityLiveRegion="polite">
            {error}
          </ThemedText>
        </Animated.View>
      ) : null}
      {ayuda ? (
        <ThemedText type="caption" themeColor="textSecondary">
          {ayuda}
        </ThemedText>
      ) : null}
    </View>
  );
}

// Con foco el borde pasa de 1,5 a 2 px; el margen interno baja medio punto para que el texto no se mueva.
const BORDE = 1;
const BORDE_CON_FOCO = 2;
const DIFERENCIA = BORDE_CON_FOCO - BORDE;

// En la web, el navegador dibuja su propio contorno al enfocar (`outline: auto`, que ignora el
// ancho): el foco ya lo marca el borde. Los tipos de React Native no traen `none` porque solo
// existe en la web.
const SIN_CONTORNO =
  Platform.OS === 'web' ? ({ outlineStyle: 'none' } as unknown as TextStyle) : null;

const styles = StyleSheet.create({
  contenedor: {
    gap: Spacing.one,
  },
  input: {
    minHeight: 52,
    borderWidth: BORDE,
    borderRadius: Radius.medium,
    paddingHorizontal: Spacing.three,
    paddingVertical: Spacing.two,
    fontFamily: Fuentes.regular,
    fontSize: 16,
  },
  multilinea: {
    minHeight: 96,
    textAlignVertical: 'top',
    paddingTop: Spacing.three,
  },
  conFoco: {
    borderWidth: BORDE_CON_FOCO,
    paddingHorizontal: Spacing.three - DIFERENCIA,
    paddingVertical: Spacing.two - DIFERENCIA,
  },
});
