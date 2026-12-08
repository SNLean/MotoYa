import { useRouter } from 'expo-router';
import { useState } from 'react';
import { FlatList, Pressable, ScrollView, StyleSheet, TextInput, View } from 'react-native';

import { ArticuloCard, ICONO_CATEGORIA } from '@/components/articulo-card';
import { ThemedText } from '@/components/themed-text';
import { Chip } from '@/components/ui/chip';
import { EmptyState } from '@/components/ui/empty-state';
import { Icon } from '@/components/ui/icon';
import { Fuentes, MaxContentWidth, Radius, Spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';
import { useAppStore } from '@/store/app-store';
import { CATEGORIAS_ARTICULO, type CategoriaArticulo } from '@/types/models';

const RELLENO = { id: 'relleno' } as const;

export default function MarketScreen() {
  const c = useTheme();
  const router = useRouter();
  const articulos = useAppStore((s) => s.articulos);
  const [busqueda, setBusqueda] = useState('');
  const [categoria, setCategoria] = useState<CategoriaArticulo | null>(null);

  const termino = busqueda.trim().toLowerCase();
  const filtrados = articulos.filter(
    (a) =>
      (!categoria || a.categoria === categoria) &&
      (!termino || `${a.titulo} ${a.descripcion}`.toLowerCase().includes(termino)),
  );

  // Con cantidad impar, un hueco evita que la última tarjeta ocupe todo el ancho.
  const celdas = filtrados.length % 2 ? [...filtrados, RELLENO] : filtrados;

  return (
    <View style={styles.flex}>
      <FlatList
        data={celdas}
        keyExtractor={(a) => a.id}
        numColumns={2}
        columnWrapperStyle={styles.columnas}
        renderItem={({ item }) =>
          'titulo' in item ? <ArticuloCard articulo={item} /> : <View style={styles.flex} />
        }
        contentContainerStyle={styles.lista}
        keyboardShouldPersistTaps="handled"
        ListHeaderComponent={
          <View style={styles.encabezado}>
            <View
              style={[styles.buscador, { backgroundColor: c.card, borderColor: c.borderStrong }]}>
              <Icon nombre="buscar" color={c.textSecondary} size={18} />
              <TextInput
                accessibilityLabel="Buscar en el marketplace"
                placeholder="Buscar cascos, repuestos, motos…"
                placeholderTextColor={c.textSecondary}
                value={busqueda}
                onChangeText={setBusqueda}
                returnKeyType="search"
                style={[styles.inputBusqueda, { color: c.text }]}
              />
            </View>
            <ScrollView
              horizontal
              showsHorizontalScrollIndicator={false}
              contentContainerStyle={styles.chips}>
              <Chip
                texto="Todo"
                seleccionado={categoria === null}
                onPress={() => setCategoria(null)}
              />
              {CATEGORIAS_ARTICULO.map((cat) => (
                <Chip
                  key={cat}
                  texto={cat}
                  icono={ICONO_CATEGORIA[cat]}
                  seleccionado={categoria === cat}
                  onPress={() => setCategoria(categoria === cat ? null : cat)}
                />
              ))}
            </ScrollView>
          </View>
        }
        ListEmptyComponent={
          <EmptyState
            icono="market"
            titulo="No encontramos nada"
            descripcion="Probá con otra búsqueda o publicá lo que estás buscando."
          />
        }
      />

      <Pressable
        accessibilityRole="button"
        accessibilityLabel="Vender algo"
        onPress={() => router.push('/vender')}
        style={({ pressed }) => [
          styles.fab,
          { backgroundColor: c.primary, borderColor: c.background },
          pressed && { opacity: 0.85 },
        ]}>
        <Icon nombre="agregar" color={c.onPrimary} size={20} />
        <ThemedText type="defaultBold" style={{ color: c.onPrimary }}>
          Vender
        </ThemedText>
      </Pressable>
    </View>
  );
}

const styles = StyleSheet.create({
  flex: {
    flex: 1,
  },
  lista: {
    padding: Spacing.three,
    paddingBottom: 96,
    gap: Spacing.three,
    width: '100%',
    maxWidth: MaxContentWidth,
    alignSelf: 'center',
  },
  columnas: {
    gap: Spacing.three,
  },
  encabezado: {
    gap: Spacing.three,
  },
  buscador: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.two,
    borderWidth: 1.5,
    borderRadius: Radius.medium,
    paddingHorizontal: Spacing.three,
    minHeight: 46,
  },
  inputBusqueda: {
    flex: 1,
    fontFamily: Fuentes.regular,
    fontSize: 16,
    paddingVertical: Spacing.two,
  },
  chips: {
    gap: Spacing.two,
  },
  fab: {
    position: 'absolute',
    right: Spacing.three,
    bottom: Spacing.three,
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.two,
    paddingHorizontal: Spacing.four,
    minHeight: 52,
    borderRadius: Radius.pill,
    // Sin sombra: un borde del color del fondo lo despega de las tarjetas de abajo.
    borderWidth: 3,
  },
});
