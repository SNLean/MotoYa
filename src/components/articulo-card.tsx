import { Image } from 'expo-image';
import { useRouter } from 'expo-router';
import { Pressable, StyleSheet, View } from 'react-native';
import { useReducedMotion } from 'react-native-reanimated';

import { ThemedText } from '@/components/themed-text';
import { Icon, type NombreIcono } from '@/components/ui/icon';
import { Radius, Spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';
import { formatearPrecio } from '@/lib/formato';
import { portadaDe } from '@/lib/fotos';
import { uriDeFoto } from '@/lib/fotos-del-telefono';
import type { Articulo, CategoriaArticulo } from '@/types/models';

export const ICONO_CATEGORIA: Record<CategoriaArticulo, NombreIcono> = {
  Motos: 'moto',
  Repuestos: 'repuestos',
  Indumentaria: 'indumentaria',
  Accesorios: 'accesorios',
  Otros: 'etiqueta',
};

/** Una foto del artículo; sin foto (los de prueba), el ícono de su categoría. */
export function FotoArticulo({
  categoria,
  alto,
  foto,
  descripcion,
}: {
  categoria: CategoriaArticulo;
  alto: number;
  foto?: string;
  /** Texto para lectores de pantalla. */
  descripcion?: string;
}) {
  const c = useTheme();
  const sinMovimiento = useReducedMotion();
  if (foto) {
    return (
      <Image
        source={{ uri: uriDeFoto(foto) }}
        style={[styles.foto, { height: alto, backgroundColor: c.primarySoft }]}
        contentFit="cover"
        transition={sinMovimiento ? 0 : 150}
        accessibilityLabel={descripcion}
      />
    );
  }
  return (
    <View style={[styles.foto, { height: alto, backgroundColor: c.primarySoft }]}>
      <Icon nombre={ICONO_CATEGORIA[categoria]} color={c.onPrimarySoft} size={alto * 0.35} />
    </View>
  );
}

export function ArticuloCard({ articulo }: { articulo: Articulo }) {
  const c = useTheme();
  const router = useRouter();

  return (
    <Pressable
      accessibilityRole="link"
      accessibilityLabel={`${articulo.titulo}, ${formatearPrecio(articulo.precio)}`}
      onPress={() => router.push({ pathname: '/articulo/[id]', params: { id: articulo.id } })}
      style={({ pressed }) => [
        styles.card,
        { backgroundColor: c.card, borderColor: c.border },
        pressed && { opacity: 0.85 },
      ]}>
      <FotoArticulo categoria={articulo.categoria} alto={110} foto={portadaDe(articulo.fotos)} />
      <View style={styles.textos}>
        <ThemedText type="price">{formatearPrecio(articulo.precio)}</ThemedText>
        <ThemedText type="small" numberOfLines={2}>
          {articulo.titulo}
        </ThemedText>
        <ThemedText type="caption" themeColor="textSecondary" numberOfLines={1}>
          {articulo.estado} · {articulo.ubicacion}
        </ThemedText>
      </View>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  card: {
    flex: 1,
    borderWidth: 1,
    borderRadius: Radius.medium,
    overflow: 'hidden',
  },
  foto: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  textos: {
    padding: Spacing.two,
    gap: Spacing.half,
  },
});
