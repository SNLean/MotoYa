import { useMemo } from 'react';
import { FlatList, View } from 'react-native';
import { openURL } from 'expo-linking';
import { Button } from '@/components/ui/button';
import { useAnunciosLocales } from '@/hooks/use-anuncios-locales';
import { avisarError } from '@/lib/avisos';

import { PostCard } from '@/components/post-card';
import { ThemedText } from '@/components/themed-text';
import { Spacing } from '@/constants/theme';
import { useAppStore } from '@/store/app-store';

export default function GuardadosScreen() {
  const { lista, cambiar } = useAnunciosLocales();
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
      ListHeaderComponent={
        lista.length ? (
          <View style={{ gap: Spacing.two }}>
            <ThemedText type="smallBold">Publicidad guardada en este dispositivo</ThemedText>
            {lista.map((a) => (
              <View key={a.id} style={{ flexDirection: 'row', alignItems: 'center' }}>
                {a.enlace ? (
                  <Button
                    titulo={a.marca}
                    compacto
                    variante="texto"
                    style={{ flex: 1 }}
                    onPress={() => {
                      void openURL(a.enlace!).catch(avisarError);
                    }}
                  />
                ) : (
                  <ThemedText style={{ flex: 1 }}>{a.marca}</ThemedText>
                )}
                <Button
                  compacto
                  variante="texto"
                  titulo="Quitar"
                  onPress={() => cambiar('guardado', a)}
                />
              </View>
            ))}
          </View>
        ) : undefined
      }
      keyExtractor={(p) => p.id}
      renderItem={({ item }) => <PostCard publicacion={item} />}
      ListEmptyComponent={
        lista.length ? undefined : (
          <ThemedText>
            {ids == null
              ? 'Guardados no está disponible.'
              : 'Todavía no guardaste publicaciones. Tocá ⋯ en el muro y elegí Guardar.'}
          </ThemedText>
        )
      }
    />
  );
}
