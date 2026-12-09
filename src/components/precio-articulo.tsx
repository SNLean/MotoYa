import { StyleSheet, View } from 'react-native';

import { ThemedText } from '@/components/themed-text';
import { Fuentes, Spacing } from '@/constants/theme';
import { formatearPrecio } from '@/lib/formato';
import { estaRebajado } from '@/lib/rebaja';
import type { Articulo } from '@/types/models';

type Props = {
  articulo: Pick<Articulo, 'precio' | 'precioAnterior'>;
  /** `price` en las tarjetas, `title` en el detalle. */
  tamano: 'price' | 'title';
};

/** Precio del artículo; rebajado, el anterior va tachado y el nuevo en rojo (`rebaja`). */
export function PrecioArticulo({ articulo, tamano }: Props) {
  const precio = formatearPrecio(articulo.precio);
  if (!estaRebajado(articulo) || articulo.precioAnterior === undefined) {
    return <ThemedText type={tamano}>{precio}</ThemedText>;
  }
  const anterior = formatearPrecio(articulo.precioAnterior);
  return (
    <View
      style={styles.fila}
      accessible
      accessibilityLabel={`Rebajado: antes ${anterior}, ahora ${precio}`}>
      <ThemedText type={tamano} themeColor="rebaja">
        {precio}
      </ThemedText>
      <ThemedText
        type={tamano === 'title' ? 'default' : 'small'}
        themeColor="textSecondary"
        style={styles.tachado}>
        {anterior}
      </ThemedText>
    </View>
  );
}

const styles = StyleSheet.create({
  fila: {
    flexDirection: 'row',
    alignItems: 'baseline',
    flexWrap: 'wrap',
    columnGap: Spacing.two,
  },
  tachado: {
    fontFamily: Fuentes.regular,
    textDecorationLine: 'line-through',
  },
});
