import AsyncStorage from '@react-native-async-storage/async-storage';
import { Image } from 'expo-image';
import { useVideoPlayer, VideoView } from 'expo-video';
import { useEffect, useRef, useState } from 'react';
import {
  ActivityIndicator,
  AppState,
  Modal,
  Pressable,
  ScrollView,
  StyleSheet,
  View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Avatar } from '@/components/ui/avatar';
import { Button } from '@/components/ui/button';
import { Icon } from '@/components/ui/icon';
import { PanelInferior } from '@/components/ui/panel-inferior';
import { ThemedText } from '@/components/themed-text';
import { useTheme } from '@/hooks/use-theme';
import { avisarError } from '@/lib/avisos';
import {
  abrirHistoria,
  borrarHistoria,
  cargarHistorias,
  DIA,
  elegirHistoria,
  publicarHistoria,
  type Historia,
  type Medio,
} from '@/lib/historias';
import { useAppStore } from '@/store/app-store';
import type { MiPerfil } from '@/types/models';

function Clip({
  uri,
  alTerminar,
  alMostrar,
}: {
  uri: string;
  alTerminar?: () => void;
  alMostrar?: () => void;
}) {
  const player = useVideoPlayer(uri, (p) => {
    p.play();
  });
  useEffect(() => {
    const fin = player.addListener('playToEnd', () => alTerminar?.());
    const estado = player.addListener('statusChange', ({ status }) => {
      if (status === 'error') avisarError(new Error('No se pudo reproducir este video.'));
    });
    return () => {
      fin.remove();
      estado.remove();
    };
  }, [player, alTerminar]);
  return (
    <VideoView
      player={player}
      nativeControls={false}
      contentFit="contain"
      onFirstFrameRender={alMostrar}
      style={styles.medio}
    />
  );
}

export function Historias({ yo, revision }: { yo: MiPerfil; revision: number }) {
  const c = useTheme();
  const inset = useSafeAreaInsets();
  const perfiles = useAppStore((s) => s.usuarios);
  const amigos = useAppStore((s) => s.amigos);
  const bloqueados = useAppStore((s) => s.bloqueados);
  const [historias, setHistorias] = useState<Historia[] | null>(null);
  const [vistas, setVistas] = useState<string[]>([]);
  const clave = `historias-vistas:${yo.id}`;
  const [crear, setCrear] = useState(false);
  const [borrador, setBorrador] = useState<Medio | null>(null);
  const [ocupado, setOcupado] = useState(false);
  const lock = useRef(false);
  const [id, setId] = useState<string | null>(null);
  const [archivo, setArchivo] = useState<{ id: string; uri: string } | null>(null);
  const [lista, setLista] = useState(false);
  const [confirmando, setConfirmando] = useState(false);
  const [version, recargar] = useState(0);
  const [ahora, reloj] = useState(Date.now);
  useEffect(() => {
    let activo = true;
    cargarHistorias()
      .then((h) => {
        if (activo) setHistorias(h);
      })
      .catch((e) => {
        if (activo) avisarError(e);
      });
    return () => {
      activo = false;
    };
  }, [version, revision, amigos, bloqueados]);
  useEffect(() => {
    let activo = true;
    AsyncStorage.getItem(clave)
      .then((raw) => {
        if (activo && raw) setVistas(JSON.parse(raw));
      })
      .catch(avisarError);
    return () => {
      activo = false;
    };
  }, [clave]);
  useEffect(() => {
    const vence = historias?.find((h) => h.creada + DIA > ahora);
    if (!vence) return;
    const t = setTimeout(() => reloj(Date.now()), Math.max(1, vence.creada + DIA - Date.now()));
    return () => clearTimeout(t);
  }, [ahora, historias]);
  useEffect(() => {
    const sub = AppState.addEventListener('change', (estado) => {
      if (estado === 'active') {
        reloj(Date.now());
        recargar((v) => v + 1);
      } else {
        setId(null);
        setLista(false);
        setArchivo(null);
        setConfirmando(false);
      }
    });
    return () => sub.remove();
  }, []);
  const visibles = (historias ?? []).filter(
    (h) =>
      h.creada + DIA > ahora &&
      (h.autor === yo.id || (amigos.includes(h.autor) && !bloqueados?.includes(h.autor))),
  );
  const autores = [...new Set([yo.id, ...visibles.map((h) => h.autor)])];
  const secuencia = autores.flatMap((a) => visibles.filter((h) => h.autor === a));
  const actual = visibles.find((h) => h.ruta === id);
  const posicion = secuencia.findIndex((h) => h.ruta === id);
  const siguiente = secuencia[posicion + 1]?.ruta ?? null;
  function seleccionar(nueva: string | null) {
    if (nueva === id && nueva !== null) return;
    setId(nueva);
    setLista(false);
    setConfirmando(false);
    setArchivo(null);
  }
  const avanzar = () => seleccionar(siguiente);
  useEffect(() => {
    if (!actual) return;
    let vigente = true;
    abrirHistoria(actual)
      .then((uri) => {
        if (vigente) setArchivo({ id: actual.ruta, uri });
      })
      .catch((e) => {
        if (vigente) {
          setId(null);
          avisarError(e);
        }
      });
    return () => {
      vigente = false;
    };
  }, [actual]);
  function mostrar() {
    setLista(true);
    if (!actual || vistas.includes(actual.ruta)) return;
    const nuevas = [...vistas.filter((v) => historias?.some((h) => h.ruta === v)), actual.ruta];
    setVistas(nuevas);
    AsyncStorage.setItem(clave, JSON.stringify(nuevas)).catch(avisarError);
  }
  useEffect(() => {
    if (!lista || confirmando || actual?.tipo !== 'foto') return;
    const t = setTimeout(() => {
      setId(siguiente);
      setLista(false);
      setArchivo(null);
    }, 5000);
    return () => clearTimeout(t);
  }, [lista, confirmando, actual, siguiente]);
  async function ejecutar(fn: () => Promise<void>) {
    if (lock.current) return;
    lock.current = true;
    setOcupado(true);
    try {
      await fn();
    } catch (e) {
      avisarError(e);
    } finally {
      lock.current = false;
      setOcupado(false);
    }
  }
  function cerrarEditor() {
    if (!lock.current) {
      setCrear(false);
      setBorrador(null);
    }
  }
  function elegir(camara: boolean) {
    void ejecutar(async () => {
      const medio = await elegirHistoria(camara);
      if (medio) setBorrador(medio);
    });
  }
  if (!historias) return null;
  return (
    <>
      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        contentContainerStyle={styles.fila}>
        {autores.map((autor) => {
          const persona = autor === yo.id ? yo : perfiles[autor];
          if (!persona) return null;
          const grupo = visibles.filter((h) => h.autor === autor);
          const nueva = grupo.find((h) => !vistas.includes(h.ruta));
          return (
            <View key={autor} style={styles.celda}>
              <Pressable
                accessibilityRole="button"
                accessibilityLabel={
                  autor === yo.id ? 'Tu historia' : `Historias de ${persona.nombreCompleto}`
                }
                onPress={() =>
                  grupo.length ? seleccionar((nueva ?? grupo[0]).ruta) : setCrear(true)
                }>
                <View style={[styles.anillo, { borderColor: nueva ? c.primary : c.border }]}>
                  <Avatar persona={persona} size={58} />
                </View>
              </Pressable>
              {autor === yo.id && (
                <Pressable
                  accessibilityRole="button"
                  accessibilityLabel="Agregar historia"
                  hitSlop={6}
                  onPress={() => setCrear(true)}
                  style={[styles.mas, { backgroundColor: c.primary }]}>
                  <Icon nombre="agregar" size={18} color={c.onPrimary} />
                </Pressable>
              )}
              <ThemedText numberOfLines={1} type="caption">
                {autor === yo.id ? 'Tu historia' : persona.nombreCompleto.split(' ')[0]}
              </ThemedText>
            </View>
          );
        })}
      </ScrollView>
      {crear && (
        <PanelInferior cerrar={cerrarEditor}>
          <ThemedText type="subtitle">Tu historia</ThemedText>
          <ThemedText themeColor="textSecondary">
            Solo amigos · 24 horas · Videos de hasta 30 segundos y 25 MB
          </ThemedText>
          {borrador ? (
            <>
              <View style={styles.preview}>
                {borrador.tipo === 'foto' ? (
                  <Image source={borrador.uri} contentFit="contain" style={styles.medio} />
                ) : (
                  <Clip uri={borrador.uri} />
                )}
              </View>
              <Button
                titulo="Compartir historia"
                cargando={ocupado}
                onPress={() =>
                  ejecutar(async () => {
                    await publicarHistoria(yo.id, borrador);
                    setBorrador(null);
                    setCrear(false);
                    recargar((v) => v + 1);
                  })
                }
              />
            </>
          ) : (
            <>
              <Button
                titulo="Galería"
                icono="galeria"
                deshabilitado={ocupado}
                onPress={() => elegir(false)}
              />
              <Button
                titulo="Cámara"
                icono="camara"
                variante="secundario"
                deshabilitado={ocupado}
                onPress={() => elegir(true)}
              />
            </>
          )}
          <Button
            titulo="Cancelar"
            variante="texto"
            deshabilitado={ocupado}
            onPress={cerrarEditor}
          />
        </PanelInferior>
      )}
      {actual && (
        <Modal visible animationType="fade" onRequestClose={() => seleccionar(null)}>
          <View
            style={[styles.visor, { paddingTop: inset.top + 8, paddingBottom: inset.bottom + 8 }]}>
            <View style={styles.barras}>
              {visibles
                .filter((h) => h.autor === actual.autor)
                .map((h) => (
                  <View
                    key={h.ruta}
                    style={[
                      styles.barra,
                      { backgroundColor: h.creada <= actual.creada ? 'white' : '#666' },
                    ]}
                  />
                ))}
            </View>
            <View style={styles.cabecera}>
              <ThemedText style={styles.blanco}>
                {actual.autor === yo.id ? 'Tu historia' : perfiles[actual.autor]?.nombreCompleto}
              </ThemedText>
              <Button
                compacto
                titulo="Cerrar"
                variante="secundario"
                onPress={() => seleccionar(null)}
              />
            </View>
            <View style={styles.medio}>
              {archivo?.id === actual.ruta ? (
                actual.tipo === 'foto' ? (
                  <Image
                    source={archivo.uri}
                    cachePolicy="none"
                    contentFit="contain"
                    style={styles.medio}
                    onLoad={mostrar}
                    onError={() => {
                      avisarError(new Error('Foto no disponible.'));
                      avanzar();
                    }}
                  />
                ) : (
                  <Clip
                    uri={archivo.uri}
                    alTerminar={confirmando ? undefined : avanzar}
                    alMostrar={mostrar}
                  />
                )
              ) : (
                <ActivityIndicator />
              )}
              <View style={[StyleSheet.absoluteFill, styles.toques]}>
                <Pressable
                  accessibilityRole="button"
                  accessibilityLabel="Historia anterior"
                  style={styles.medio}
                  onPress={() => seleccionar(secuencia[Math.max(0, posicion - 1)].ruta)}
                />
                <Pressable
                  accessibilityRole="button"
                  accessibilityLabel="Siguiente historia"
                  style={styles.medio}
                  onPress={avanzar}
                />
              </View>
            </View>
            {actual.autor === yo.id && (
              <Button
                titulo={confirmando ? 'Confirmar eliminación' : 'Eliminar historia'}
                variante="secundario"
                cargando={ocupado}
                onPress={() =>
                  confirmando
                    ? ejecutar(async () => {
                        await borrarHistoria(actual);
                        seleccionar(null);
                        setHistorias((v) => v?.filter((h) => h.ruta !== actual.ruta) ?? null);
                      })
                    : setConfirmando(true)
                }
              />
            )}
          </View>
        </Modal>
      )}
    </>
  );
}
const styles = StyleSheet.create({
  fila: { paddingVertical: 8, gap: 8 },
  celda: { width: 78, alignItems: 'center', gap: 5 },
  anillo: { borderWidth: 2, padding: 3, borderRadius: 40 },
  mas: {
    position: 'absolute',
    right: 3,
    top: 44,
    width: 25,
    height: 25,
    borderRadius: 14,
    alignItems: 'center',
    justifyContent: 'center',
  },
  visor: { flex: 1, backgroundColor: '#101211', paddingHorizontal: 10 },
  barras: { flexDirection: 'row', gap: 3 },
  barra: { flex: 1, height: 3, borderRadius: 2 },
  cabecera: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: 8,
  },
  blanco: { color: 'white' },
  preview: { height: 200, backgroundColor: '#101211' },
  medio: { flex: 1 },
  toques: { flexDirection: 'row' },
});
