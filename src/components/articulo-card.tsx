import { Image } from 'expo-image';
import { useRouter } from 'expo-router';
import { Pressable, StyleSheet, View, type StyleProp, type ViewStyle } from 'react-native';
import { useReducedMotion } from 'react-native-reanimated';

import { PrecioArticulo } from '@/components/precio-articulo';
import { ThemedText } from '@/components/themed-text';
import { Icon, type NombreIcono } from '@/components/ui/icon';
import { Colors, Fuentes, Radius, Spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';
import { formatearPrecio, tiempoRelativo } from '@/lib/formato';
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
  alMedir,
  categoria,
  alto,
  foto,
  descripcion,
}: {
  categoria?: CategoriaArticulo;
  alMedir?: (ancho: number, alto: number) => void;
  alto: number | 'cuadrada';
  foto?: string;
  /** Texto para lectores de pantalla. */
  descripcion?: string;
}) {
  const c = useTheme();
  const sinMovimiento = useReducedMotion();
  const estilo = [
    styles.foto,
    { backgroundColor: c.primarySoft },
    alto === 'cuadrada' ? styles.cuadrada : { height: alto },
  ];
  if (foto) {
    return (
      <Image
        source={{ uri: uriDeFoto(foto) }}
        onLoad={alMedir && (({ source }) => alMedir(source.width, source.height))}
        style={estilo}
        contentFit="cover"
        transition={sinMovimiento ? 0 : 150}
        accessibilityLabel={descripcion}
      />
    );
  }
  return (
    <View style={estilo}>
      {categoria && (
        <Icon
          nombre={ICONO_CATEGORIA[categoria]}
          color={c.onPrimarySoft}
          size={alto === 'cuadrada' ? 48 : alto * 0.35}
        />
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

export function ArticuloCard({
  articulo,
  favorito = false,
  alFavorito,
}: {
  articulo: Articulo;
  favorito?: boolean;
  alFavorito?: () => void;
}) {
  const c = useTheme();
  const router = useRouter();
  const antiguedad = alFavorito ? tiempoRelativo(articulo.creadoEn) : null;

  const enlace = (
    <Pressable
      accessibilityRole="link"
      accessibilityLabel={[
        articulo.titulo,
        formatearPrecio(articulo.precio),
        articulo.precioAnterior !== undefined && estaRebajado(articulo)
          ? `rebajado de ${formatearPrecio(articulo.precioAnterior)}`
          : null,
        articulo.vendidoEn ? 'vendido' : null,
        alFavorito && articulo.estado,
        alFavorito && articulo.ubicacion,
        antiguedad,
      ]
        .filter(Boolean)
        .join(', ')}
      onPress={() => router.push({ pathname: '/articulo/[id]', params: { id: articulo.id } })}
      style={({ pressed }) => [
        alFavorito
          ? styles.enlace
          : [styles.card, { backgroundColor: c.card, borderColor: c.border }],
        pressed && { opacity: 0.85 },
      ]}>
      <View>
        <FotoArticulo
          categoria={articulo.categoria}
          alto={alFavorito ? 'cuadrada' : 110}
          foto={portadaDe(articulo.fotos)}
        />
        {articulo.vendidoEn ? (
          <EtiquetaVendido style={alFavorito ? styles.vendidoMarket : styles.vendido} />
        ) : null}
      </View>
      <View style={[styles.textos, alFavorito && styles.textosMarket]}>
        <PrecioArticulo articulo={articulo} tamano="price" />
        <ThemedText type="small" numberOfLines={2}>
          {articulo.titulo}
        </ThemedText>
        <ThemedText type="caption" themeColor="textSecondary" numberOfLines={1}>
          {alFavorito ? articulo.estado : `${articulo.estado} · ${articulo.ubicacion}`}
        </ThemedText>
        {alFavorito && (
          <View style={styles.lugar}>
            <ThemedText
              type="caption"
              themeColor="textSecondary"
              numberOfLines={1}
              style={styles.ciudad}>
              {articulo.ubicacion}
            </ThemedText>
            <ThemedText type="caption" themeColor="textSecondary">
              {' '}
              · {antiguedad}
            </ThemedText>
          </View>
        )}
      </View>
    </Pressable>
  );

  if (!alFavorito) return enlace;
  return (
    <View
      style={[
        styles.card,
        styles.market,
        c === Colors.dark && { backgroundColor: c.card, borderColor: c.border },
      ]}>
      {enlace}
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={`${favorito ? 'Quitar de favoritos' : 'Guardar en favoritos'}: ${articulo.titulo}`}
        accessibilityState={{ selected: favorito }}
        hitSlop={6}
        onPress={alFavorito}
        style={({ pressed }) => [styles.favorito, pressed && { opacity: 0.8 }]}>
        <Icon nombre="meGustaActivo" size={19} color={favorito ? '#D52B43' : '#59635E'} />
      </Pressable>
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    flex: 1,
    borderWidth: 1,
    borderRadius: Radius.medium,
    overflow: 'hidden',
  },
  market: { borderRadius: 16, backgroundColor: '#fff', borderColor: '#E4E8E3' },
  enlace: { flexGrow: 1 },
  cuadrada: { width: '100%', aspectRatio: 1 },
  textosMarket: { padding: 12, gap: 4 },
  lugar: { flexDirection: 'row', alignItems: 'baseline' },
  ciudad: { flexShrink: 1 },
  vendidoMarket: { position: 'absolute', left: 8, bottom: 8 },
  favorito: {
    position: 'absolute',
    right: 8,
    top: 8,
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: '#fff',
    alignItems: 'center',
    justifyContent: 'center',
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
