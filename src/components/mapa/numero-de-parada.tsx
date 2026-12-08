import { StyleSheet, View } from 'react-native';

import { ThemedText } from '@/components/themed-text';
import { Fuentes } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';

type Props = {
  numero: number;
  /** La última parada: va en lima, como lo que pide atención. */
  destino: boolean;
};

/**
 * Círculo con el número de la parada en la lista de la tarjeta. En el mapa, el
 * mismo círculo, un poco más grande, lo dibuja `mapa-de-paradas.tsx`.
 */
export function NumeroDeParada({ numero, destino }: Props) {
  const c = useTheme();
  return (
    <View
      style={[
        styles.circulo,
        { backgroundColor: destino ? c.accent : c.primary, borderColor: c.text },
      ]}>
      <ThemedText
        type="smallBold"
        themeColor={destino ? 'onAccent' : 'onPrimary'}
        style={styles.numero}>
        {numero}
      </ThemedText>
    </View>
  );
}

const styles = StyleSheet.create({
  circulo: {
    width: 26,
    height: 26,
    borderRadius: 13,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  numero: {
    fontFamily: Fuentes.bold,
  },
});
