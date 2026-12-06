import { useState } from 'react';
import { StyleSheet, TextInput, View, type TextInputProps } from 'react-native';

import { ThemedText } from '@/components/themed-text';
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
  const mensaje = error ?? ayuda;
  // El borde se distingue del fondo (3:1 o más); con foco pasa a verde y con error a rojo.
  const borde = error ? c.danger : conFoco ? c.primary : c.borderStrong;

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
          { color: c.text, backgroundColor: c.card, borderColor: borde },
          style,
        ]}
        {...props}
      />
      {mensaje ? (
        <ThemedText type="caption" themeColor={error ? 'danger' : 'textSecondary'}>
          {mensaje}
        </ThemedText>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  contenedor: {
    gap: Spacing.one,
  },
  input: {
    minHeight: 48,
    borderWidth: 1.5,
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
});
