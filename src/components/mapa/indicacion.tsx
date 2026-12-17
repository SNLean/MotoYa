import { Image } from 'expo-image';
import { StatusBar } from 'expo-status-bar';
import { Pressable, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { ThemedText } from '@/components/themed-text';
import { formatearDistancia } from '@/lib/formato';
import type { Navegacion } from '@/lib/indicaciones';

type Paso = NonNullable<Navegacion['paso']>;

// Tipos de maniobra de Valhalla. Los trazos parten de abajo, como el recorrido.
function flecha(tipo: number) {
  const espejo = [9, 10, 11, 12, 18, 20, 23, 37].includes(tipo);
  let trazo = 'M32 55V9M18 23L32 9l14 14';
  if ([10, 15].includes(tipo)) trazo = 'M54 56V39Q54 16 30 16H8m10-10L8 16l10 10';
  if ([9, 16, 18, 19, 20, 21, 23, 24, 37, 38].includes(tipo)) trazo = 'M47 56V40L15 8m0 17V8h17';
  if ([11, 14].includes(tipo)) trazo = 'M51 56V12L10 40m4-17-4 17 17 4';
  if ([12, 13].includes(tipo)) trazo = 'M51 56V26a18 18 0 0 0-36 0v17M5 33l10 10 10-10';
  if ([26, 27].includes(tipo)) trazo = 'M32 57V49a19 19 0 1 1 17-10M49 24v15H34';
  if ([4, 5, 6].includes(tipo)) trazo = 'M13 56V9h38l-9 12 9 12H13';
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="128" height="128" viewBox="0 0 64 64"><path transform="${espejo ? 'translate(64 0) scale(-1 1)' : 'scale(1)'}" d="${trazo}" fill="none" stroke="white" stroke-width="6" stroke-linecap="round" stroke-linejoin="round"/></svg>`;
  return `data:image/svg+xml;base64,${btoa(svg)}`;
}

export function Indicacion({
  paso,
  desdeInicio,
  destino,
  compacta,
  expandida,
  onPress,
}: {
  paso: Paso | string;
  desdeInicio: boolean;
  destino: string;
  compacta: boolean;
  expandida: boolean;
  onPress: () => void;
}) {
  const { top, left, right } = useSafeAreaInsets();
  if (typeof paso === 'string') {
    return (
      <Pressable
        accessibilityRole="button"
        accessibilityState={{ expanded: expandida }}
        onPress={onPress}
        style={[
          styles.banda,
          { paddingTop: top + 6, paddingLeft: left + 18, paddingRight: right + 12 },
        ]}>
        <StatusBar style="light" />
        <View style={{ minHeight: compacta ? 36 : 85, justifyContent: 'center' }}>
          <ThemedText type="defaultBold" style={styles.distancia}>
            {paso}
          </ThemedText>
          {!compacta && <ThemedText style={{ color: '#30ceff' }}>Destino: {destino}</ThemedText>}
        </View>
      </Pressable>
    );
  }
  const distancia = desdeInicio
    ? `Desde el inicio · ${formatearDistancia(paso.metros)}`
    : paso.metros === 0
      ? 'Ahora'
      : formatearDistancia(paso.metros);
  const calle = paso.destino
    ? destino
    : [26, 27].includes(paso.tipo)
      ? paso.instruccion
      : paso.calle || paso.instruccion;
  const tamano = compacta ? 36 : 66;
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityState={{ expanded: expandida }}
      accessibilityLabel={`${distancia}. ${paso.instruccion}`}
      accessibilityHint={expandida ? 'Ocultar opciones de ruta' : 'Mostrar opciones de ruta'}
      onPress={onPress}
      style={[
        styles.banda,
        { paddingTop: top + 6, paddingLeft: left + 12, paddingRight: right + 12 },
      ]}>
      <StatusBar style="light" />
      <Image
        accessible={false}
        source={{ uri: flecha(paso.tipo) }}
        style={{ width: tamano, height: tamano }}
      />
      <View style={[styles.textos, compacta && styles.compacta]}>
        <ThemedText
          type="defaultBold"
          style={[styles.distancia, desdeInicio && { fontSize: 16, flexShrink: 1 }]}>
          {!desdeInicio && paso.destino && paso.metros === 0 ? 'Llegaste' : distancia}
        </ThemedText>
        <ThemedText
          type="defaultBold"
          numberOfLines={compacta ? 1 : 2}
          adjustsFontSizeToFit
          minimumFontScale={0.75}
          style={[styles.calle, compacta && styles.breve]}>
          {calle}
        </ThemedText>
      </View>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  banda: {
    backgroundColor: '#000',
    flexDirection: 'row',
    alignItems: 'center',
    gap: 15,
    paddingBottom: 10,
  },
  textos: { flex: 1 },
  compacta: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  distancia: { color: '#fff', fontSize: 22, lineHeight: 27 },
  calle: { color: '#30ceff', fontSize: 24, lineHeight: 29, minHeight: 58 },
  breve: { flex: 1, minHeight: 0, fontSize: 20, lineHeight: 26 },
});
