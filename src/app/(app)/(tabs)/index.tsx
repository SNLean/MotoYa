import { useLocalSearchParams, useRouter } from 'expo-router';
import { useMemo, useRef, useState } from 'react';
import { FlatList, StyleSheet, View } from 'react-native';

import { PostCard } from '@/components/post-card';
import { AnuncioDelBanco } from '@/components/anuncio-del-banco';
import { Composer } from '@/components/composer';
import { CrearRecorrido } from '@/components/mapa/crear-recorrido';
import type { BorradorRuta } from '@/lib/ruta-compartida';
import type { MiPerfil } from '@/types/models';
import { Historias } from '@/components/historias';
import { tieneHashtag } from '@/lib/hashtags';
import { Button } from '@/components/ui/button';
import { EmptyState } from '@/components/ui/empty-state';
import { MaxContentWidth, Spacing } from '@/constants/theme';
import { avisarError } from '@/lib/avisos';
import { cargarMuro } from '@/lib/datos/comunidad';
import { MAXIMO_INICIO, paraInicio } from '@/lib/datos/publicaciones';
import { supabaseConfigurado } from '@/lib/supabase';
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
        <View style={{ gap: Spacing.two }}>
          {!etiqueta && <Historias key={yo.id} yo={yo} revision={revision} />}
          <PublicarEnMuro key={`publicar-${yo.id}`} yo={yo} />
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

function PublicarEnMuro({ yo }: { yo: MiPerfil }) {
  const [ruta, setRuta] = useState<BorradorRuta>();
  const [planificando, planificar] = useState(false);
  return (
    <>
      <Composer
        yo={yo}
        ruta={ruta?.ruta}
        elegirRuta={() => planificar(true)}
        quitarRuta={() => setRuta(undefined)}
        alPublicar={() => setRuta(undefined)}
      />
      {planificando && (
        <CrearRecorrido
          inicial="planificar"
          ubicacion={null}
          rutaInicial={ruta}
          cerrar={() => planificar(false)}
          adjuntar={(recorrido) => {
            setRuta(recorrido);
            planificar(false);
          }}
        />
      )}
    </>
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
