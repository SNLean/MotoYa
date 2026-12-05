import { StyleSheet, TextInput, View, type TextInputProps } from 'react-native';

import { ThemedText } from '@/components/themed-text';
import { Radius, Spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';

type Props = TextInputProps & {
  etiqueta: string;
  error?: string;
  ayuda?: string;
};

export function TextField({ etiqueta, error, ayuda, style, multiline, ...props }: Props) {
  const c = useTheme();
  const mensaje = error ?? ayuda;

  return (
    <View style={styles.contenedor}>
      <ThemedText type="smallBold">{etiqueta}</ThemedText>
      <TextInput
        accessibilityLabel={etiqueta}
        placeholderTextColor={c.textSecondary}
        multiline={multiline}
        style={[
          styles.input,
          multiline && styles.multilinea,
          {
            color: c.text,
            backgroundColor: c.card,
            borderColor: error ? c.danger : c.border,
          },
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
    borderWidth: 1,
    borderRadius: Radius.medium,
    paddingHorizontal: Spacing.three,
    paddingVertical: Spacing.two,
    fontSize: 16,
  },
  multilinea: {
    minHeight: 96,
    textAlignVertical: 'top',
    paddingTop: Spacing.three,
  },
});
