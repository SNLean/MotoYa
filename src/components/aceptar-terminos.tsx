import * as WebBrowser from 'expo-web-browser';
import { Pressable, StyleSheet, View } from 'react-native';

import { ThemedText } from '@/components/themed-text';
import { Casilla } from '@/components/ui/casilla';
import { Spacing } from '@/constants/theme';
import { URL_PRIVACIDAD, URL_TERMINOS } from '@/lib/terminos';

type Props = {
  aceptada: boolean;
  onCambiar: (aceptada: boolean) => void;
  error?: string;
};

/**
 * La casilla obligatoria para crear la cuenta: el consentimiento expreso a la
 * política de privacidad y a los términos (Ley 25.326, arts. 5 y 6). Viene
 * desmarcada y los enlaces abren las páginas en el navegador (en la web, en
 * otra pestaña), para que nadie pierda lo que ya escribió.
 */
export function AceptarTerminos({ aceptada, onCambiar, error }: Props) {
  return (
    <Casilla
      etiqueta="Acepto la política de privacidad y los términos y condiciones."
      marcada={aceptada}
      onCambiar={onCambiar}
      error={error}>
      <View style={styles.enlaces}>
        <Enlace titulo="Leer la política de privacidad" direccion={URL_PRIVACIDAD} />
        <Enlace titulo="Leer los términos y condiciones" direccion={URL_TERMINOS} />
      </View>
    </Casilla>
  );
}

function Enlace({ titulo, direccion }: { titulo: string; direccion: string }) {
  return (
    <Pressable
      accessibilityRole="link"
      accessibilityHint="Se abre en el navegador."
      hitSlop={Spacing.one}
      onPress={() => void WebBrowser.openBrowserAsync(direccion)}>
      <ThemedText type="smallBold" themeColor="primary" style={styles.subrayado}>
        {titulo}
      </ThemedText>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  enlaces: {
    alignItems: 'flex-start',
    gap: Spacing.two,
  },
  subrayado: {
    textDecorationLine: 'underline',
  },
});
