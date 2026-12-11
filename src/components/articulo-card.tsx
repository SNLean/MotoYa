import { Image } from 'expo-image';
import { useRouter } from 'expo-router';
import { Pressable, StyleSheet, View, type StyleProp, type ViewStyle } from 'react-native';
import { useReducedMotion } from 'react-native-reanimated';

import { PrecioArticulo } from '@/components/precio-articulo';
import { ThemedText } from '@/components/themed-text';
import { Icon, type NombreIcono } from '@/components/ui/icon';
import { Fuentes, Radius, Spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';
import { formatearPrecio } from '@/lib/formato';
import { portadaDe } from '@/lib/fotos';
import { estaRebajado } from '@/lib/rebaja';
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
  categoria?: CategoriaArticulo;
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
      {categoria && (
        <Icon nombre={ICONO_CATEGORIA[categoria]} color={c.onPrimarySoft} size={alto * 0.35} />
      )}
    </View>
  );
}

/** Etiqueta lima «Vendido»: el artículo sigue a la vista 10 minutos y después se borra. */
export function EtiquetaVendido({ style }: { style?: StyleProp<ViewStyle> }) {
  const c = useTheme();
  return (
    <View style={[styles.etiquetaVendido, { backgroundColor: c.accent }, style]}>
      <Icon nombre="checkCirculo" color={c.onAccent} size={14} />
      <ThemedText type="caption" style={[styles.textoVendido, { color: c.onAccent }]}>
        Vendido
      </ThemedText>
    </View>
  );
}

export function ArticuloCard({ articulo }: { articulo: Articulo }) {
  const c = useTheme();
  const router = useRouter();

  return (
    <Pressable
      accessibilityRole="link"
      accessibilityLabel={[
        articulo.titulo,
        formatearPrecio(articulo.precio),
        articulo.precioAnterior !== undefined && estaRebajado(articulo)
          ? `rebajado de ${formatearPrecio(articulo.precioAnterior)}`
          : null,
        articulo.vendidoEn ? 'vendido' : null,
      ]
        .filter(Boolean)
        .join(', ')}
      onPress={() => router.push({ pathname: '/articulo/[id]', params: { id: articulo.id } })}
      style={({ pressed }) => [
        styles.card,
        { backgroundColor: c.card, borderColor: c.border },
        pressed && { opacity: 0.85 },
      ]}>
      <View>
        <FotoArticulo categoria={articulo.categoria} alto={110} foto={portadaDe(articulo.fotos)} />
        {articulo.vendidoEn ? <EtiquetaVendido style={styles.vendido} /> : null}
      </View>
      <View style={styles.textos}>
        <PrecioArticulo articulo={articulo} tamano="price" />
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
  vendido: {
    position: 'absolute',
    left: Spacing.two,
    top: Spacing.two,
  },
  etiquetaVendido: {
    flexDirection: 'row',
    alignItems: 'center',
    alignSelf: 'flex-start',
    gap: Spacing.one,
    paddingHorizontal: Spacing.two,
    paddingVertical: Spacing.half,
    borderRadius: Radius.pill,
  },
  textoVendido: {
    fontFamily: Fuentes.semibold,
  },
});
