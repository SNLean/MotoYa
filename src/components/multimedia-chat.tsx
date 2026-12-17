import { useEvent } from 'expo';
import {
  AudioModule,
  RecordingPresets,
  setAudioModeAsync,
  useAudioPlayer,
  useAudioPlayerStatus,
  useAudioRecorder,
  useAudioRecorderState,
} from 'expo-audio';
import { getDocumentAsync } from 'expo-document-picker';
import { File, Paths } from 'expo-file-system';
import { Image } from 'expo-image';
import { launchImageLibraryAsync } from 'expo-image-picker';
import { useNavigation } from 'expo-router';
import { SymbolView } from 'expo-symbols';
import { useVideoPlayer, type VideoPlayer, VideoView } from 'expo-video';
import { useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react';
import {
  ActivityIndicator,
  AppState,
  Platform,
  Pressable,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { FotoAmpliable } from '@/components/foto-ampliable';
import { Fuentes, Radius, Spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';
import { avisarError } from '@/lib/avisos';
import { urlAdjuntoChat } from '@/lib/datos/adjuntos-chat';
import { ErrorDatos } from '@/lib/datos/error';
import { ErrorFotos, prepararFoto, sacarFoto } from '@/lib/fotos-del-telefono';
import type { AdjuntoChat } from '@/types/models';

const formatos: Record<string, string> = {
  jpg: 'image/jpeg',
  jpeg: 'image/jpeg',
  png: 'image/png',
  webp: 'image/webp',
  mp4: 'video/mp4',
  mov: 'video/quicktime',
  webm: 'audio/webm',
  m4a: 'audio/mp4',
  mp3: 'audio/mpeg',
};
const permitidos = [...new Set([...Object.values(formatos), 'video/webm'])];
const seleccionables = [...permitidos, 'audio/x-m4a', 'audio/m4a', 'image/jpg'];
type Borrador = { uri: string; mime: string };

function limpiar(uri: string) {
  try {
    if (uri.startsWith('blob:')) URL.revokeObjectURL(uri);
    else if (Platform.OS !== 'web' && uri.startsWith(`${Paths.cache.uri.replace(/\/$/, '')}/`)) {
      new File(uri).delete();
    }
  } catch {
    // La caché puede haber sido purgada por el sistema.
  }
}

async function elegirGaleria(): Promise<Borrador | null> {
  const resultado = await launchImageLibraryAsync({ mediaTypes: ['images', 'videos'] });
  if (resultado.canceled) return null;
  const asset = resultado.assets[0];
  if (asset.type === 'video' || asset.mimeType?.startsWith('video/')) {
    const mime =
      asset.mimeType ||
      (asset.fileName?.toLowerCase().endsWith('.mov') ? 'video/quicktime' : 'video/mp4');
    return { uri: asset.uri, mime };
  }
  return { uri: await prepararFoto(asset), mime: 'image/jpeg' };
}

async function elegirArchivo(): Promise<Borrador | null> {
  const resultado = await getDocumentAsync({
    type: seleccionables,
    copyToCacheDirectory: true,
    base64: false,
  });
  if (resultado.canceled) return null;
  const { uri, mimeType, name } = resultado.assets[0];
  const tipo = mimeType
    ?.split(';')[0]
    .trim()
    .toLowerCase()
    .replace(/^audio\/(x-)?m4a$/, 'audio/mp4')
    .replace(/^image\/jpg$/, 'image/jpeg');
  const mime =
    !tipo || tipo === 'application/octet-stream'
      ? formatos[name.slice(name.lastIndexOf('.') + 1).toLowerCase()]
      : tipo;
  if (!permitidos.includes(mime)) {
    limpiar(uri);
    throw new ErrorDatos(
      'Elegí una foto JPG, PNG o WebP, un video MP4 o MOV, o audio M4A, WebM o MP3.',
    );
  }
  if (mime.startsWith('image/')) {
    try {
      const tamano = await Image.loadAsync(uri);
      try {
        return {
          uri: await prepararFoto({ uri, width: tamano.width, height: tamano.height }),
          mime: 'image/jpeg',
        };
      } finally {
        tamano.release();
      }
    } finally {
      limpiar(uri);
    }
  }
  return { uri, mime };
}

function useFuente({ ruta, tipo }: AdjuntoChat, intento = 0) {
  const [resultado, setResultado] = useState<{ ruta: string; tipo: string; url: string }>();
  useEffect(() => {
    let vigente = true;
    urlAdjuntoChat({ ruta, tipo }).then(
      (url) => {
        if (vigente) setResultado({ ruta, tipo, url });
      },
      () => {
        if (vigente) setResultado({ ruta, tipo, url: '' });
      },
    );
    return () => {
      vigente = false;
    };
  }, [ruta, tipo, intento]);
  return resultado?.ruta === ruta && resultado.tipo === tipo ? resultado.url : undefined;
}

export function useUrlAdjunto(adjunto: AdjuntoChat): string | undefined {
  return useFuente(adjunto) || undefined;
}

const iconos = {
  adjuntar: ['paperclip', 'attach_file'],
  camara: ['camera.fill', 'photo_camera'],
  grabar: ['mic.fill', 'mic'],
  enviar: ['paperplane.fill', 'send'],
  detener: ['stop.fill', 'stop'],
  descartar: ['trash', 'delete'],
  escuchar: ['play.fill', 'play_arrow'],
  pausa: ['pause.fill', 'pause'],
} as const;

function Boton({
  icono,
  etiqueta,
  accion,
  desactivado,
}: {
  icono: keyof typeof iconos;
  etiqueta: string;
  accion: () => void;
  desactivado?: boolean;
}) {
  const c = useTheme();
  const [ios, android] = iconos[icono];
  const fondo =
    icono === 'detener'
      ? c.danger
      : ['enviar', 'grabar', 'escuchar', 'pausa'].includes(icono)
        ? c.primary
        : undefined;
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={etiqueta}
      onPress={accion}
      disabled={desactivado}
      style={({ pressed }) => [
        s.boton,
        { backgroundColor: fondo, opacity: pressed || desactivado ? 0.5 : 1 },
      ]}>
      <SymbolView
        name={{ ios, android, web: android }}
        size={21}
        tintColor={fondo ? c.onPrimary : c.text}
      />
    </Pressable>
  );
}

function tiempo(segundos: number) {
  const n = Number.isFinite(segundos) ? Math.max(0, Math.floor(segundos)) : 0;
  return `${Math.floor(n / 60)}:${String(n % 60).padStart(2, '0')}`;
}

const velocidades = [1, 1.5, 2, 0.5];

function Velocidad({ cambiar }: { cambiar: (valor: number) => void }) {
  const c = useTheme();
  const [indice, setIndice] = useState(0);
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={`Velocidad ${velocidades[indice]}×`}
      style={[s.velocidad, { backgroundColor: c.backgroundElement }]}
      onPress={() => {
        const siguiente = (indice + 1) % velocidades.length;
        cambiar(velocidades[siguiente]);
        setIndice(siguiente);
      }}>
      <Text style={{ color: c.text, fontFamily: Fuentes.semibold }}>{velocidades[indice]}×</Text>
    </Pressable>
  );
}

type Reproductor = { pause: () => void };
let reproduciendo: Reproductor | undefined;

function usePausa(player: Reproductor, enCurso: boolean) {
  const navigation = useNavigation();
  useEffect(() => navigation.addListener('blur', () => player.pause()), [navigation, player]);
  useEffect(() => {
    if (!enCurso) return;
    reproduciendo?.pause();
    reproduciendo = player;
    return () => {
      if (reproduciendo === player) reproduciendo = undefined;
    };
  }, [enCurso, player]);
}

function AudioChat({ uri, reintentar }: { uri: string; reintentar?: () => void }) {
  const c = useTheme();
  const player = useAudioPlayer(uri);
  const estado = useAudioPlayerStatus(player);
  const { duration, currentTime, playing } = estado;
  const [ancho, setAncho] = useState(0);
  usePausa(player, playing);

  async function alternar() {
    if (playing) return player.pause();
    if (estado.didJustFinish || (duration > 0 && currentTime >= duration)) await player.seekTo(0);
    player.play();
  }

  if (estado.error) return <FalloMedio reintentar={reintentar} />;
  return (
    <View style={[s.fila, s.audio, { backgroundColor: c.backgroundElement }]}>
      <Boton
        icono={playing ? 'pausa' : 'escuchar'}
        etiqueta={playing ? 'Pausar' : 'Escuchar'}
        accion={() => void alternar().catch(avisarError)}
      />
      <Pressable
        accessibilityRole="adjustable"
        accessibilityLabel="Posición del audio"
        accessibilityValue={{ text: `${tiempo(currentTime)} de ${tiempo(duration)}` }}
        accessibilityActions={[{ name: 'increment' }, { name: 'decrement' }]}
        onAccessibilityAction={({ nativeEvent }) => {
          const paso = nativeEvent.actionName === 'increment' ? 5 : -5;
          void player
            .seekTo(Math.max(0, Math.min(duration, currentTime + paso)))
            .catch(avisarError);
        }}
        style={s.posicion}
        onLayout={(e) => setAncho(e.nativeEvent.layout.width)}
        onPress={(e) => {
          if (ancho && duration)
            void player.seekTo((duration * e.nativeEvent.locationX) / ancho).catch(avisarError);
        }}>
        <View pointerEvents="none" style={[s.pista, { backgroundColor: c.border }]}>
          <View
            style={[
              s.pista,
              {
                backgroundColor: c.primary,
                width: `${duration > 0 ? Math.min(100, (100 * currentTime) / duration) : 0}%`,
              },
            ]}
          />
        </View>
        <Text pointerEvents="none" style={[s.tiempo, { color: c.text }]}>
          {tiempo(currentTime)} / {tiempo(duration)}
        </Text>
      </Pressable>
      <Velocidad cambiar={(valor) => player.setPlaybackRate(valor)} />
    </View>
  );
}

function ajustarVideo(player: VideoPlayer, valor: number) {
  player.playbackRate = valor;
}

function VideoChat({ uri, reintentar }: { uri: string; reintentar?: () => void }) {
  const player = useVideoPlayer(uri);
  const { status } = useEvent(player, 'statusChange', { status: player.status });
  const { isPlaying } = useEvent(player, 'playingChange', { isPlaying: player.playing });
  usePausa(player, isPlaying);
  if (status === 'error') return <FalloMedio reintentar={reintentar} />;
  return (
    <View>
      <VideoView player={player} nativeControls contentFit="contain" style={s.medio} />
      <Velocidad cambiar={(valor) => ajustarVideo(player, valor)} />
    </View>
  );
}

function FalloMedio({ reintentar }: { reintentar?: () => void }) {
  const c = useTheme();
  return (
    <Text
      style={{ color: c.text, backgroundColor: c.card, padding: 12 }}
      accessibilityRole={reintentar ? 'button' : undefined}
      onPress={reintentar}>
      {reintentar ? 'Archivo no disponible. Reintentar' : 'No se pudo abrir el archivo.'}
    </Text>
  );
}

function Vista({
  uri,
  tipo,
  adjunto,
  reintentar,
}: {
  uri: string;
  tipo: AdjuntoChat['tipo'];
  adjunto?: AdjuntoChat;
  reintentar?: () => void;
}) {
  if (tipo === 'audio') return <AudioChat uri={uri} reintentar={reintentar} />;
  if (tipo === 'video') return <VideoChat uri={uri} reintentar={reintentar} />;
  return (
    <FotoAmpliable
      uri={uri}
      etiqueta="Ampliar foto"
      alAbrir={adjunto ? () => urlAdjuntoChat(adjunto) : undefined}>
      <Image source={{ uri }} cachePolicy="none" style={s.medio} contentFit="cover" />
    </FotoAmpliable>
  );
}

export function MedioChat({ adjunto }: { adjunto: AdjuntoChat }) {
  const [intento, cambiarIntento] = useState(0);
  const uri = useFuente(adjunto, intento);
  const reintentar = () => cambiarIntento((n) => n + 1);
  const c = useTheme();
  if (uri === undefined) return <ActivityIndicator color={c.text} />;
  if (!uri) return <FalloMedio reintentar={reintentar} />;
  return (
    <Vista key={uri} uri={uri} tipo={adjunto.tipo} adjunto={adjunto} reintentar={reintentar} />
  );
}

function Cronometro({ grabador }: { grabador: ReturnType<typeof useAudioRecorder> }) {
  const c = useTheme();
  const { durationMillis } = useAudioRecorderState(grabador);
  return (
    <Text style={[s.grabando, { color: c.danger }]}>Grabando {tiempo(durationMillis / 1000)}</Text>
  );
}

async function restaurarAudio() {
  await setAudioModeAsync({ allowsRecording: false }).catch(avisarError);
}

type Props = {
  pausada?: boolean;
  onEnviar: (texto: string) => Promise<void>;
  onAdjunto: (uri: string, mime: string) => Promise<void>;
};

export function BarraChat({ onEnviar, onAdjunto, pausada }: Props) {
  const c = useTheme();
  const { bottom } = useSafeAreaInsets();
  const navigation = useNavigation();
  const [texto, setTexto] = useState('');
  const [borrador, setBorrador] = useState<Borrador | null>(null);
  const [grabando, setGrabando] = useState(false);
  const [elegir, setElegir] = useState(false);
  const [ocupado, setOcupado] = useState(false);
  const montado = useRef(false);
  const bloqueo = useRef(false);
  const enviando = useRef(false);
  const activo = useRef(false);
  const grabador = useAudioRecorder(RecordingPresets.HIGH_QUALITY, (estado) => {
    if (estado.hasError && activo.current) {
      activo.current = false;
      setGrabando(false);
      void restaurarAudio();
      avisarError(new ErrorDatos('Se interrumpió la grabación. Probá de nuevo.'));
    }
  });

  const ejecutar = useCallback(async (accion: () => Promise<void>) => {
    if (bloqueo.current) return;
    bloqueo.current = true;
    setOcupado(true);
    try {
      await accion();
    } catch (error) {
      if (montado.current)
        avisarError(error instanceof ErrorFotos ? new ErrorDatos(error.message) : error);
    } finally {
      bloqueo.current = false;
      if (montado.current) setOcupado(false);
    }
  }, []);

  const revisar = useCallback((archivo: Borrador | null) => {
    setElegir(false);
    if (!archivo) return;
    if (montado.current) setBorrador(archivo);
    else limpiar(archivo.uri);
  }, []);

  useLayoutEffect(() => {
    montado.current = true;
    return () => {
      montado.current = false;
      if (!activo.current) return;
      activo.current = false;
      const uri = grabador.uri;
      void grabador
        .stop()
        .then(() => {
          const ruta = Platform.OS === 'web' ? grabador.uri : uri;
          if (ruta) limpiar(ruta);
        })
        .catch(() => {})
        .finally(restaurarAudio);
    };
  }, [grabador]);

  useEffect(
    () => () => {
      // Al salir durante una subida, la promesa de envío conserva el archivo hasta terminar.
      if (borrador && !enviando.current) limpiar(borrador.uri);
    },
    [borrador],
  );

  async function grabar() {
    setElegir(false);
    reproduciendo?.pause();
    const permiso = await AudioModule.requestRecordingPermissionsAsync();
    if (!permiso.granted) throw new ErrorDatos('Permití el acceso al micrófono para grabar audio.');
    if (!montado.current || !navigation.isFocused()) return;
    try {
      await setAudioModeAsync({ allowsRecording: true, playsInSilentMode: true });
      if (!montado.current) return;
      await grabador.prepareToRecordAsync();
      if (!montado.current && Platform.OS !== 'web') return;
      grabador.record();
      activo.current = true;
      if (!montado.current || !navigation.isFocused() || AppState.currentState === 'background') {
        activo.current = false;
        await grabador.stop();
        if (grabador.uri) limpiar(grabador.uri);
        return;
      }
      setGrabando(true);
    } catch {
      throw new ErrorDatos('No se pudo grabar. Revisá el permiso del micrófono.');
    } finally {
      if (!activo.current) await restaurarAudio();
    }
  }

  const detener = useCallback(
    (descartar: boolean) =>
      ejecutar(async () => {
        if (!activo.current) return;
        activo.current = false;
        try {
          await grabador.stop();
          if (!montado.current && Platform.OS !== 'web') return;
          const uri = grabador.uri;
          if (!uri) throw new ErrorDatos('No se grabó audio. Probá de nuevo.');
          if (descartar) limpiar(uri);
          else {
            const mime =
              Platform.OS === 'web' && MediaRecorder.isTypeSupported('audio/webm')
                ? 'audio/webm'
                : 'audio/mp4';
            revisar({ uri, mime });
          }
        } finally {
          await restaurarAudio();
          if (montado.current) setGrabando(false);
        }
      }),
    [ejecutar, grabador, revisar],
  );

  useEffect(() => {
    if (pausada) {
      reproduciendo?.pause();
      if (grabando) void detener(false);
    }
  }, [pausada, grabando, detener]);

  useEffect(() => {
    if (!grabando) return;
    const salir = navigation.addListener('blur', () => void detener(false));
    const app = AppState.addEventListener('change', (estado) => {
      if (estado === 'background') void detener(false);
    });
    return () => {
      salir();
      app.remove();
    };
  }, [detener, grabando, navigation]);

  async function enviar() {
    if (borrador) {
      enviando.current = true;
      try {
        await onAdjunto(borrador.uri, borrador.mime);
        if (montado.current) setBorrador(null);
      } finally {
        enviando.current = false;
        if (!montado.current) limpiar(borrador.uri);
      }
    } else if (texto.trim()) {
      await onEnviar(texto.trim());
      setTexto('');
    }
  }

  const tipo = borrador?.mime.startsWith('image/')
    ? 'foto'
    : borrador?.mime.startsWith('video/')
      ? 'video'
      : 'audio';
  return (
    <View
      style={[
        s.barra,
        { backgroundColor: c.card, borderTopColor: c.border, paddingBottom: bottom + Spacing.two },
      ]}>
      {elegir && !ocupado && (
        <View style={s.fila}>
          {(
            [
              ['Fotos y videos', elegirGaleria],
              ['Archivos y audios', elegirArchivo],
            ] as const
          ).map(([nombre, abrir]) => (
            <Pressable
              accessibilityRole="button"
              key={nombre}
              style={{ flex: 1, paddingVertical: 14 }}
              onPress={() => {
                setElegir(false);
                void ejecutar(async () => revisar(await abrir()));
              }}>
              <Text style={{ color: c.primary, fontFamily: Fuentes.semibold, textAlign: 'center' }}>
                {nombre}
              </Text>
            </Pressable>
          ))}
        </View>
      )}
      {borrador && !ocupado && (
        <View style={s.preview}>
          <Vista uri={borrador.uri} tipo={tipo} />
        </View>
      )}
      <View style={s.fila}>
        {borrador || grabando ? (
          <>
            <Boton
              icono="descartar"
              etiqueta="Descartar"
              desactivado={ocupado}
              accion={() => (grabando ? void detener(true) : setBorrador(null))}
            />
            {grabando ? (
              <Cronometro grabador={grabador} />
            ) : (
              <Text style={[s.grabando, { color: c.text }]}>
                {ocupado ? 'Enviando…' : `Enviar ${tipo}`}
              </Text>
            )}
          </>
        ) : (
          <>
            <Boton
              icono="adjuntar"
              etiqueta="Adjuntar foto, video o audio"
              desactivado={ocupado}
              accion={() => setElegir(!elegir)}
            />
            <Boton
              icono="camara"
              etiqueta="Sacar foto"
              desactivado={ocupado}
              accion={() =>
                void ejecutar(async () => {
                  const uri = await sacarFoto();
                  if (uri) revisar({ uri, mime: 'image/jpeg' });
                })
              }
            />
            <TextInput
              accessibilityLabel="Mensaje"
              placeholder="Mensaje"
              placeholderTextColor={c.textSecondary}
              value={texto}
              onChangeText={setTexto}
              multiline
              maxLength={1000}
              editable={!ocupado}
              submitBehavior="submit"
              returnKeyType="send"
              onSubmitEditing={() => void ejecutar(enviar)}
              style={[s.input, { color: c.text, backgroundColor: c.backgroundElement }]}
            />
          </>
        )}
        {ocupado ? (
          <ActivityIndicator style={s.boton} color={c.primary} />
        ) : grabando ? (
          <Boton icono="detener" etiqueta="Detener grabación" accion={() => void detener(false)} />
        ) : borrador || texto.trim() ? (
          <Boton icono="enviar" etiqueta="Enviar" accion={() => void ejecutar(enviar)} />
        ) : (
          <Boton icono="grabar" etiqueta="Grabar audio" accion={() => void ejecutar(grabar)} />
        )}
      </View>
    </View>
  );
}

const s = StyleSheet.create({
  barra: {
    borderTopWidth: StyleSheet.hairlineWidth,
    paddingHorizontal: Spacing.two,
    paddingTop: Spacing.two,
    gap: Spacing.two,
  },
  fila: { flexDirection: 'row', alignItems: 'center', gap: Spacing.one },
  boton: {
    height: 44,
    width: 44,
    borderRadius: Radius.pill,
    alignItems: 'center',
    justifyContent: 'center',
  },
  input: {
    flex: 1,
    minHeight: 44,
    maxHeight: 112,
    fontFamily: Fuentes.regular,
    fontSize: 16,
    paddingHorizontal: Spacing.three,
    paddingVertical: 10,
    borderRadius: Radius.large,
  },
  grabando: { flex: 1, textAlign: 'center', fontFamily: Fuentes.semibold, fontSize: 16 },
  preview: { alignSelf: 'center', maxWidth: '100%' },
  medio: { width: 220, height: 166, borderRadius: Radius.medium, backgroundColor: '#111' },
  audio: { width: 228, maxWidth: '100%', padding: Spacing.one, borderRadius: Radius.large },
  velocidad: {
    minWidth: 44,
    minHeight: 44,
    alignSelf: 'flex-end',
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: Radius.medium,
  },
  posicion: { flex: 1, minHeight: 44, justifyContent: 'center', gap: Spacing.one },
  pista: { height: 4, borderRadius: Radius.pill },
  tiempo: { fontSize: 12, fontFamily: Fuentes.regular, fontVariant: ['tabular-nums'] },
});
