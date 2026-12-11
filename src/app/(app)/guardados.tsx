import { useMemo } from 'react';
import { FlatList } from 'react-native';

import { PostCard } from '@/components/post-card';
import { ThemedText } from '@/components/themed-text';
import { Spacing } from '@/constants/theme';
import { useAppStore } from '@/store/app-store';

export default function GuardadosScreen() {
  const ids = useAppStore((s) => s.guardados);
  const publicaciones = useAppStore((s) => s.publicaciones);
  const visibles = useMemo(() => {
    const porId = new Map(publicaciones.map((p) => [p.id, p]));
    return (ids ?? []).flatMap((id) => porId.get(id) ?? []);
  }, [ids, publicaciones]);
  return (
    <FlatList
      contentContainerStyle={{ padding: Spacing.three, gap: Spacing.three }}
      data={visibles}
      keyExtractor={(p) => p.id}
      renderItem={({ item }) => <PostCard publicacion={item} />}
      ListEmptyComponent={
        <ThemedText>
          {ids == null
            ? 'Guardados no está disponible.'
            : 'Todavía no guardaste publicaciones. Tocá ⋯ en el muro y elegí Guardar.'}
        </ThemedText>
      }
    />
  );
}
