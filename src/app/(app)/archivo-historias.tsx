import { Image } from 'expo-image';
import { useRouter } from 'expo-router';
import { useEffect, useState } from 'react';
import { ActivityIndicator, FlatList, Pressable, StyleSheet, View } from 'react-native';
import { ThemedText } from '@/components/themed-text';
import { Button } from '@/components/ui/button';
import { Icon } from '@/components/ui/icon';
import { VisorHistorias } from '@/components/visor-historias';
import { Spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';
import { mensajeDeError } from '@/lib/datos/error';
import {
  borrarHistoria,
  cargarHistorias,
  fuenteHistoria,
  historiasHabilitadas,
  type Historia,
} from '@/lib/historias';
import { useAppStore } from '@/store/app-store';

function Miniatura({ historia, abrir }: { historia: Historia; abrir: () => void }) {
  const c = useTheme();
  const [fuente, setFuente] = useState<{ uri: string; headers?: Record<string, string> } | null>(
    null,
  );
  const [fallo, setFallo] = useState(false);
  useEffect(() => {
    let activo = true;
    fuenteHistoria(historia, true)
      .then((f) => {
        if (activo) setFuente(f);
      })
      .catch(() => {
        if (activo) setFallo(true);
      });
    return () => {
      activo = false;
    };
  }, [historia]);
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={`Abrir ${historia.tipo} del ${new Date(historia.creada).toLocaleDateString()}`}
      onPress={abrir}
      style={[styles.celda, { backgroundColor: c.backgroundElement }]}>
      {fuente && !fallo ? (
        <Image
          source={fuente}
          style={StyleSheet.absoluteFill}
          contentFit="cover"
          cachePolicy="none"
          onError={() => setFallo(true)}
        />
      ) : fallo ? (
        <Icon nombre="galeria" color={c.textSecondary} />
      ) : (
        <ActivityIndicator color={c.primary} />
      )}
      {historia.tipo === 'video' && (
        <View style={styles.tipo}>
          <ThemedText style={{ color: '#fff' }}>Video</ThemedText>
        </View>
      )}
    </Pressable>
  );
}

export default function ArchivoHistorias() {
  const yo = useAppStore((s) => s.yo?.id);
  return <PantallaArchivo key={yo} yo={yo} />;
}

function PantallaArchivo({ yo }: { yo: string | undefined }) {
  const c = useTheme();
  const router = useRouter();
  const [historias, setHistorias] = useState<Historia[] | null>(null);
  const [actual, setActual] = useState<string | null>(null);
  const [error, setError] = useState('');
  const [intento, reintentar] = useState(0);
  useEffect(() => {
    let activo = true;
    if (historiasHabilitadas && yo) {
      cargarHistorias(true)
        .then((lista) => {
          if (activo) {
            if (lista === null) setError('Archivo de historias no disponible.');
            else setHistorias(lista.filter((h) => h.autor === yo));
          }
        })
        .catch((e) => {
          if (activo) setError(mensajeDeError(e));
        });
    }
    return () => {
      activo = false;
    };
  }, [yo, intento]);
  if (!historiasHabilitadas || !yo)
    return (
      <View style={styles.pagina}>
        <ThemedText>Historias no disponibles.</ThemedText>
      </View>
    );
  return (
    <View style={styles.pagina}>
      <ThemedText themeColor="textSecondary">Solo vos podés ver tu archivo.</ThemedText>
      {error ? (
        <>
          <ThemedText accessibilityRole="alert" style={{ color: c.danger }}>
            {error}
          </ThemedText>
          <Button
            titulo="Reintentar"
            onPress={() => {
              setError('');
              reintentar((n) => n + 1);
            }}
          />
        </>
      ) : historias === null ? (
        <ActivityIndicator color={c.primary} />
      ) : (
        <FlatList
          data={historias}
          numColumns={3}
          keyExtractor={(h) => h.ruta}
          columnWrapperStyle={styles.columnas}
          contentContainerStyle={styles.lista}
          ListEmptyComponent={
            <ThemedText themeColor="textSecondary">
              Todavía no tenés historias archivadas.
            </ThemedText>
          }
          renderItem={({ item }) => (
            <Miniatura historia={item} abrir={() => setActual(item.ruta)} />
          )}
        />
      )}
      {actual && historias && (
        <VisorHistorias
          historias={historias}
          inicial={actual}
          yo={yo}
          archivo
          cerrar={() => setActual(null)}
          configurar={() => {
            setActual(null);
            router.push('/ocultar-historias');
          }}
          responder={async () => {}}
          alVer={() => {}}
          alBorrar={async (h) => {
            await borrarHistoria(h);
            setHistorias((lista) => lista?.filter((item) => item.ruta !== h.ruta) ?? null);
            setActual(null);
          }}
        />
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  pagina: { flex: 1, padding: Spacing.three, gap: Spacing.two },
  lista: { gap: Spacing.two },
  columnas: { gap: Spacing.two },
  celda: {
    flex: 1,
    maxWidth: '33%',
    aspectRatio: 0.75,
    alignItems: 'center',
    justifyContent: 'center',
    overflow: 'hidden',
  },
  tipo: {
    position: 'absolute',
    bottom: 4,
    right: 4,
    backgroundColor: '#000a',
    paddingHorizontal: 4,
  },
});
