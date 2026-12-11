import { useState } from 'react';
import {
  Pressable,
  ScrollView,
  StyleSheet,
  View,
  type NativeScrollEvent,
  type NativeSyntheticEvent,
} from 'react-native';

import { FotoArticulo } from '@/components/articulo-card';
import { ThemedText } from '@/components/themed-text';
import { VisorDeFotos } from '@/components/visor-de-fotos';
import { Radius, Spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';
import { useToqueDoble } from '@/hooks/use-toque-doble';
import type { CategoriaArticulo } from '@/types/models';

type Props = {
  fotos: string[];
  categoria?: CategoriaArticulo;
  titulo: string;
  alto: number;
  onDobleToque?: () => void;
};

/**
 * Fotos del artículo de a una, deslizando de costado, en el orden del vendedor.
 * Al tocar una se abre a pantalla completa (`VisorDeFotos`).
 */
export function GaleriaDeFotos({ fotos, categoria, titulo, alto, onDobleToque }: Props) {
  const tocarFoto = useToqueDoble();
  const c = useTheme();
  const [ancho, setAncho] = useState(0);
  const [actual, setActual] = useState(0);
  const [ampliada, setAmpliada] = useState<number | null>(null);

  const visor = (
    <VisorDeFotos
      fotos={fotos}
      titulo={titulo}
      inicial={ampliada}
      onCerrar={() => setAmpliada(null)}
    />
  );

  const foto = (i: number, descripcion: string) => (
    <Pressable
      accessibilityRole="imagebutton"
      accessibilityLabel={descripcion}
      accessibilityHint="Abre la foto a pantalla completa"
      onPress={() =>
        onDobleToque ? tocarFoto(onDobleToque, () => setAmpliada(i)) : setAmpliada(i)
      }>
      <FotoArticulo categoria={categoria} alto={alto} foto={fotos[i]} descripcion={descripcion} />
    </Pressable>
  );

  if (fotos.length === 0) {
    return (
      <View style={styles.marco}>
        <FotoArticulo categoria={categoria} alto={alto} descripcion={titulo} />
      </View>
    );
  }

  if (fotos.length === 1) {
    return (
      <View style={styles.marco}>
        {foto(0, titulo)}
        {visor}
      </View>
    );
  }

  const alDeslizar = (e: NativeSyntheticEvent<NativeScrollEvent>) => {
    if (ancho > 0) setActual(Math.round(e.nativeEvent.contentOffset.x / ancho));
  };

  return (
    <View style={styles.marco} onLayout={(e) => setAncho(e.nativeEvent.layout.width)}>
      <ScrollView
        horizontal
        pagingEnabled
        showsHorizontalScrollIndicator={false}
        onMomentumScrollEnd={alDeslizar}
        onScroll={alDeslizar}
        scrollEventThrottle={100}>
        {fotos.map((uri, i) => (
          <View key={uri} style={{ width: ancho }}>
            {foto(i, `${titulo}, foto ${i + 1} de ${fotos.length}`)}
          </View>
        ))}
      </ScrollView>
      <View
        style={[styles.contador, { backgroundColor: c.card, borderColor: c.border }]}
        accessibilityElementsHidden
        importantForAccessibility="no-hide-descendants">
        <ThemedText type="caption">
          {Math.min(actual, fotos.length - 1) + 1} / {fotos.length}
        </ThemedText>
      </View>
      {visor}
    </View>
  );
}

const styles = StyleSheet.create({
  marco: {
    borderRadius: Radius.medium,
    overflow: 'hidden',
  },
  contador: {
    position: 'absolute',
    right: Spacing.two,
    bottom: Spacing.two,
    paddingHorizontal: Spacing.two,
    paddingVertical: Spacing.half,
    borderRadius: Radius.pill,
    borderWidth: 1,
  },
});
