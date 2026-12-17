import { Image } from 'expo-image';
import { useRouter } from 'expo-router';
import { useVideoPlayer, VideoView } from 'expo-video';
import { useEffect, useRef, useState } from 'react';
import { AppState, Pressable, ScrollView, StyleSheet, View } from 'react-native';
import { VisorHistorias } from '@/components/visor-historias';
import { ErrorDatos, mensajeDeError } from '@/lib/datos/error';
import { Avatar } from '@/components/ui/avatar';
import { Button } from '@/components/ui/button';
import { Icon } from '@/components/ui/icon';
import { PanelInferior } from '@/components/ui/panel-inferior';
import { ThemedText } from '@/components/themed-text';
import { useTheme } from '@/hooks/use-theme';
import { avisarError } from '@/lib/avisos';
import {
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

function Clip({ uri }: { uri: string }) {
  const player = useVideoPlayer(uri, (p) => p.play());
  return <VideoView player={player} contentFit="contain" style={styles.medio} />;
}

export function Historias({ yo, revision }: { yo: MiPerfil; revision: number }) {
  const c = useTheme();
  const router = useRouter();
  const perfiles = useAppStore((s) => s.usuarios);
  const amigos = useAppStore((s) => s.amigos);
  const bloqueados = useAppStore((s) => s.bloqueados);
  const [historias, setHistorias] = useState<Historia[] | null>(null);
  const [problema, setProblema] = useState('');
  const [crear, setCrear] = useState(false);
  const [borrador, setBorrador] = useState<Medio | null>(null);
  const [ocupado, setOcupado] = useState(false);
  const lock = useRef(false);
  const [id, setId] = useState<string | null>(null);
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
  const secuencia = id ? autores.flatMap((a) => visibles.filter((h) => h.autor === a)) : [];
  const actual = visibles.find((h) => h.ruta === id);
  async function responder(h: Historia, texto: string) {
    const store = useAppStore.getState();
    if (store.yo?.id !== yo.id) throw new ErrorDatos('Sesión no disponible.');
    const chat = await store.abrirChatDirecto(h.autor);
    if (useAppStore.getState().yo?.id !== yo.id) throw new ErrorDatos('Sesión no disponible.');
    await store.enviarMensaje(chat, texto, h.ruta);
  }
  async function ejecutar(fn: () => Promise<void>) {
    if (lock.current) return;
    lock.current = true;
    setProblema('');
    setOcupado(true);
    try {
      await fn();
    } catch (e) {
      setProblema(mensajeDeError(e));
    } finally {
      lock.current = false;
      setOcupado(false);
    }
  }
  function cerrarEditor() {
    if (!lock.current) {
      setProblema('');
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
          const nueva = autor === yo.id ? undefined : grupo.find((h) => !h.vista);
          return (
            <View key={autor} style={styles.celda}>
              <Pressable
                accessibilityRole="button"
                accessibilityLabel={
                  autor === yo.id ? 'Tu historia' : `Historias de ${persona.nombreCompleto}`
                }
                onPress={() => (grupo.length ? setId((nueva ?? grupo[0]).ruta) : setCrear(true))}>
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
            Solo amigos · 24 horas · Videos de hasta 60 segundos y 150 MiB
          </ThemedText>
          {!!problema && (
            <ThemedText accessibilityRole="alert" themeColor="danger">
              {problema}
            </ThemedText>
          )}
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
        <VisorHistorias
          historias={secuencia}
          inicial={actual.ruta}
          yo={yo.id}
          cerrar={() => {
            setId(null);
            recargar((v) => v + 1);
          }}
          configurar={() => {
            setId(null);
            router.push('/ocultar-historias');
          }}
          responder={responder}
          alBorrar={async (h) => {
            await borrarHistoria(h);
            setId(null);
            setHistorias((prev) => prev?.filter((item) => item.ruta !== h.ruta) ?? null);
          }}
          alVer={(h) =>
            setHistorias(
              (prev) =>
                prev?.map((item) =>
                  item.ruta === h.ruta && !item.vista ? { ...item, vista: true } : item,
                ) ?? null,
            )
          }
        />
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
  preview: { height: 200, backgroundColor: '#101211' },
  medio: { flex: 1 },
});
