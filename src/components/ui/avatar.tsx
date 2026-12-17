import { Image } from 'expo-image';
import { useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';

import { FotoAmpliable } from '@/components/foto-ampliable';
import { Fuentes } from '@/constants/theme';
import { useImagenPerfil } from '@/hooks/use-foto-perfil';
import { iniciales } from '@/lib/formato';

/**
 * Colores de la calle (verde taller, petróleo, azul colectivo, ladrillo, ciruela,
 * oliva, tierra y pizarra), todos con 4,5:1 o más para la letra blanca.
 * Cada persona tiene siempre el mismo, así se la reconoce en el muro.
 */
const FONDOS = [
  '#0F6B45',
  '#155E6E',
  '#1E4E8C',
  '#9A3A1E',
  '#6B2E5F',
  '#4F5B1F',
  '#7A4B1E',
  '#3F4A44',
];

function colorPara(id: string): string {
  let hash = 0;
  for (let i = 0; i < id.length; i += 1) hash = (hash * 31 + id.charCodeAt(i)) >>> 0;
  return FONDOS[hash % FONDOS.length];
}

type Props = {
  persona: { id: string; nombreCompleto: string };
  size?: number;
  ampliable?: boolean;
};

export function Avatar({ persona, size = 40, ampliable = false }: Props) {
  const foto = useImagenPerfil(persona.id);
  const [fallida, marcarFallida] = useState<string>();
  const mini = foto?.mini;
  const avatar = (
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
      {mini && mini !== fallida && (
        <Image
          source={mini}
          recyclingKey={mini}
          cachePolicy="memory"
          style={StyleSheet.absoluteFill}
          onError={() => marcarFallida(mini)}
        />
      )}
    </View>
  );
  return ampliable && foto?.uri ? (
    <FotoAmpliable uri={foto.uri} etiqueta={`Ampliar foto de ${persona.nombreCompleto}`}>
      {avatar}
    </FotoAmpliable>
  ) : (
    avatar
  );
}

const styles = StyleSheet.create({
  circulo: {
    overflow: 'hidden',
    alignItems: 'center',
    justifyContent: 'center',
  },
  texto: {
    color: '#FFFFFF',
    fontFamily: Fuentes.bold,
  },
});
