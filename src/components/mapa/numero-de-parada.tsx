import { StyleSheet, Text, View } from 'react-native';

import { Fuentes } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';

type Props = {
  numero: number;
  /** La última parada: va en lima, como lo que pide atención. */
  destino: boolean;
  /** Más chico, para la lista del panel. */
  chico?: boolean;
};

/** Círculo con el número de la parada, en el mapa y en la lista. */
export function NumeroDeParada({ numero, destino, chico = false }: Props) {
  const c = useTheme();
  return (
    <View
      style={[
        styles.circulo,
        chico && styles.chico,
        { backgroundColor: destino ? c.accent : c.primary, borderColor: c.text },
      ]}>
      <Text style={[styles.texto, { color: destino ? c.onAccent : c.onPrimary }]}>{numero}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  circulo: {
    width: 30,
    height: 30,
    borderRadius: 15,
    borderWidth: 2,
    alignItems: 'center',
    justifyContent: 'center',
  },
  chico: {
    width: 26,
    height: 26,
    borderRadius: 13,
    borderWidth: 1,
  },
  texto: {
    fontFamily: Fuentes.bold,
    fontSize: 14,
  },
});
