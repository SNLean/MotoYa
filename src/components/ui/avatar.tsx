import { StyleSheet, Text, View } from 'react-native';

import { iniciales } from '@/lib/formato';

/** Fondos con buen contraste para texto blanco. */
const FONDOS = [
  '#C2410C',
  '#0F766E',
  '#1D4ED8',
  '#7E22CE',
  '#BE123C',
  '#4D7C0F',
  '#A16207',
  '#0E7490',
];

function colorPara(id: string): string {
  let hash = 0;
  for (let i = 0; i < id.length; i += 1) hash = (hash * 31 + id.charCodeAt(i)) >>> 0;
  return FONDOS[hash % FONDOS.length];
}

type Props = {
  persona: { id: string; nombre: string; apellido: string };
  size?: number;
};

export function Avatar({ persona, size = 40 }: Props) {
  return (
    <View
      accessibilityElementsHidden
      importantForAccessibility="no-hide-descendants"
      style={[
        styles.circulo,
        {
          width: size,
          height: size,
          borderRadius: size / 2,
          backgroundColor: colorPara(persona.id),
        },
      ]}>
      <Text style={[styles.texto, { fontSize: size * 0.4 }]}>{iniciales(persona)}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  circulo: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  texto: {
    color: '#FFFFFF',
    fontWeight: 700,
  },
});
