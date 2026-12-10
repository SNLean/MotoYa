import { useState } from 'react';
import { Pressable, StyleSheet, TextInput, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Icon } from '@/components/ui/icon';
import { Fuentes, Radius, Spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';
import { avisarError } from '@/lib/avisos';

type Props = {
  placeholder: string;
  /** Si devuelve una promesa que falla, el texto vuelve a la barra y se avisa el error. */
  onEnviar: (texto: string) => void | Promise<unknown>;
};

/** Barra inferior para escribir un comentario o un mensaje. */
export function MessageBar({ placeholder, onEnviar }: Props) {
  const c = useTheme();
  const insets = useSafeAreaInsets();
  const [texto, setTexto] = useState('');
  const vacio = !texto.trim();

  const enviar = async () => {
    if (vacio) return;
    const escrito = texto;
    setTexto('');
    try {
      await onEnviar(escrito);
    } catch (error) {
      // No se pierde lo escrito.
      setTexto((ahora) => ahora || escrito);
      avisarError(error);
    }
  };

  return (
    <View
      style={[
        styles.barra,
        {
          backgroundColor: c.card,
          borderTopColor: c.border,
          paddingBottom: Spacing.two + insets.bottom,
        },
      ]}>
      <TextInput
        accessibilityLabel={placeholder}
        placeholder={placeholder}
        placeholderTextColor={c.textSecondary}
        value={texto}
        onChangeText={setTexto}
        onSubmitEditing={enviar}
        maxLength={1000}
        submitBehavior="submit"
        returnKeyType="send"
        multiline
        style={[styles.input, { color: c.text, backgroundColor: c.backgroundElement }]}
      />
      <Pressable
        accessibilityRole="button"
        accessibilityLabel="Enviar"
        disabled={vacio}
        onPress={enviar}
        style={[styles.boton, { backgroundColor: c.primary }, vacio && styles.deshabilitado]}>
        <Icon nombre="enviar" color={c.onPrimary} size={18} />
      </Pressable>
    </View>
  );
}

const styles = StyleSheet.create({
  barra: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    gap: Spacing.two,
    paddingHorizontal: Spacing.three,
    paddingTop: Spacing.two,
    borderTopWidth: StyleSheet.hairlineWidth,
  },
  input: {
    flex: 1,
    minHeight: 42,
    maxHeight: 120,
    borderRadius: Radius.large,
    paddingHorizontal: Spacing.three,
    paddingTop: 11,
    paddingBottom: 11,
    fontFamily: Fuentes.regular,
    fontSize: 16,
  },
  boton: {
    width: 42,
    height: 42,
    borderRadius: 21,
    alignItems: 'center',
    justifyContent: 'center',
  },
  deshabilitado: {
    opacity: 0.4,
  },
});
