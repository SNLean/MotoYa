import { useFocusEffect, useLocalSearchParams, useRouter } from 'expo-router';
import { useCallback, useMemo, useRef, useState } from 'react';
import { FlatList, StyleSheet, View } from 'react-native';

import { PostCard } from '@/components/post-card';
import { AnuncioDelBanco } from '@/components/anuncio-del-banco';
import { Historias } from '@/components/historias';
import { tieneHashtag } from '@/lib/hashtags';
import { Button } from '@/components/ui/button';
import { EmptyState } from '@/components/ui/empty-state';
import { MaxContentWidth, Spacing } from '@/constants/theme';
import { avisarError } from '@/lib/avisos';
import { cargarMuro } from '@/lib/datos/comunidad';
import { MAXIMO_INICIO, paraInicio } from '@/lib/datos/publicaciones';
import { supabaseConfigurado } from '@/lib/supabase';
import { useTheme } from '@/hooks/use-theme';
import { useAppStore } from '@/store/app-store';
import { usePromociones, visibilidadMuro } from '@/hooks/use-promociones';
import { armarMuro, type FilaMuro } from '@/lib/promociones';

export default function InicioScreen() {
  const yo = useAppStore((s) => s.yo);
  const publicaciones = useAppStore((s) => s.publicaciones);
  const { etiqueta } = useLocalSearchParams<{ etiqueta?: string }>();
  const promociones = useAppStore((s) => s.promociones);
  const { asignadas, alVer, visibles, enInicio, ocultar } = usePromociones(!!etiqueta);
  const filas = useMemo<FilaMuro[]>(() => {
    const limite = supabaseConfigurado ? MAXIMO_INICIO : publicaciones.length;
    const inicio = publicaciones.filter(paraInicio);
    if (!etiqueta) return armarMuro(inicio, promociones ?? [], asignadas, limite);
    return inicio
      .slice(0, limite)
      .filter((p) => tieneHashtag(p.texto, etiqueta))
      .map((publicacion, i) => ({ publicacion, posicion: i + 1 }));
  }, [asignadas, etiqueta, promociones, publicaciones]);
  const router = useRouter();
  const [actualizando, setActualizando] = useState(false);
  const [revision, actualizarHistorias] = useState(0);
  const cargaEnCurso = useRef(false);
  // Al volver de «Crear», la historia recién compartida ya tiene que estar en la fila.
  useFocusEffect(useCallback(() => actualizarHistorias((v) => v + 1), []));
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

  return (
    <FlatList
      refreshing={actualizando}
      onRefresh={actualizar}
      alwaysBounceVertical
      data={filas}
      viewabilityConfig={visibilidadMuro}
      onViewableItemsChanged={alVer}
      keyExtractor={(fila) => (fila.anuncio ? `ads-${fila.anuncio.id}` : fila.publicacion.id)}
      renderItem={({ item }) =>
        item.anuncio ? (
          <AnuncioDelBanco
            anuncio={item.anuncio}
            alOcultar={() => ocultar(item.posicion)}
            visible={enInicio && visibles.some((f) => f.anuncio === item.anuncio)}
          />
        ) : (
          <PostCard
            publicacion={item.publicacion}
            marca={item.marca}
            alOcultarAnuncio={item.marca ? () => ocultar(item.posicion) : undefined}
          />
        )
      }
      ListHeaderComponent={
        <View style={{ gap: Spacing.three }}>
          {!etiqueta && <Historias key={yo.id} yo={yo} revision={revision} />}
          {etiqueta && (
            <Button
              titulo={`${etiqueta} · Ver todo el muro`}
              onPress={() => router.setParams({ etiqueta: undefined })}
            />
          )}
          <Linea />
        </View>
      }
      ItemSeparatorComponent={Linea}
      ListEmptyComponent={
        <EmptyState
          icono="inicio"
          titulo={etiqueta ? `Sin publicaciones con ${etiqueta}` : 'Está tranqui el muro'}
          descripcion="Contá por dónde anduviste y arrancá la ronda.">
          <Button
            titulo="Crear publicación"
            onPress={() => router.push({ pathname: '/crear', params: { modo: 'publicacion' } })}
          />
        </EmptyState>
      }
      contentContainerStyle={styles.lista}
      keyboardShouldPersistTaps="handled"
    />
  );
}

/** Una línea fina de borde a borde entre publicaciones. */
function Linea() {
  const c = useTheme();
  return <View style={[styles.linea, { backgroundColor: c.border }]} />;
}

const styles = StyleSheet.create({
  linea: { height: StyleSheet.hairlineWidth, marginHorizontal: -Spacing.three },
  lista: {
    padding: Spacing.three,
    gap: Spacing.three,
    width: '100%',
    maxWidth: MaxContentWidth,
    alignSelf: 'center',
  },
});
