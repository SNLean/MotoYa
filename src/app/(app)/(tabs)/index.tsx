import { useLocalSearchParams, useRouter } from 'expo-router';
import { useRef, useState } from 'react';
import { FlatList, StyleSheet, View } from 'react-native';

import { PostCard } from '@/components/post-card';
import { Composer } from '@/components/composer';
import { Historias } from '@/components/historias';
import { tieneHashtag } from '@/lib/hashtags';
import { Button } from '@/components/ui/button';
import { EmptyState } from '@/components/ui/empty-state';
import { MaxContentWidth, Spacing } from '@/constants/theme';
import { avisarError } from '@/lib/avisos';
import { cargarMuro } from '@/lib/datos/comunidad';
import { MAXIMO_INICIO } from '@/lib/datos/publicaciones';
import { supabaseConfigurado } from '@/lib/supabase';
import { useAppStore } from '@/store/app-store';

export default function InicioScreen() {
  const yo = useAppStore((s) => s.yo);
  const publicaciones = useAppStore((s) => s.publicaciones);
  const { etiqueta } = useLocalSearchParams<{ etiqueta?: string }>();
  const router = useRouter();
  const [actualizando, setActualizando] = useState(false);
  const [revision, actualizarHistorias] = useState(0);
  const cargaEnCurso = useRef(false);
  async function actualizar() {
    actualizarHistorias((v) => v + 1);
    if (cargaEnCurso.current) return;
    cargaEnCurso.current = true;
    setActualizando(true);
    try {
      await cargarMuro();
    } catch (error) {
      avisarError(error);
    } finally {
      cargaEnCurso.current = false;
      setActualizando(false);
    }
  }
  if (!yo) return null;
  const recientes = supabaseConfigurado ? publicaciones.slice(0, MAXIMO_INICIO) : publicaciones;

  return (
    <FlatList
      refreshing={actualizando}
      onRefresh={actualizar}
      alwaysBounceVertical
      data={etiqueta ? recientes.filter((p) => tieneHashtag(p.texto, etiqueta)) : recientes}
      keyExtractor={(p) => p.id}
      renderItem={({ item }) => <PostCard publicacion={item} />}
      ListHeaderComponent={
        <View style={{ gap: Spacing.two }}>
          {!etiqueta && <Historias key={yo.id} yo={yo} revision={revision} />}
          <Composer yo={yo} />
          {etiqueta && (
            <Button
              titulo={`${etiqueta} · Ver todo el muro`}
              onPress={() => router.setParams({ etiqueta: undefined })}
            />
          )}
        </View>
      }
      ListEmptyComponent={
        <EmptyState
          icono="inicio"
          titulo={etiqueta ? `Sin publicaciones con ${etiqueta}` : 'Está tranqui el muro'}
          descripcion="Contá por dónde anduviste y arrancá la ronda."
        />
      }
      contentContainerStyle={styles.lista}
      keyboardShouldPersistTaps="handled"
    />
  );
}

const styles = StyleSheet.create({
  lista: {
    padding: Spacing.three,
    gap: Spacing.three,
    width: '100%',
    maxWidth: MaxContentWidth,
    alignSelf: 'center',
  },
});
