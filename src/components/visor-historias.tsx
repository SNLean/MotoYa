import { useEventListener } from 'expo';
import { Image } from 'expo-image';
import { StatusBar } from 'expo-status-bar';
import { SymbolView } from 'expo-symbols';
import { useVideoPlayer, VideoView } from 'expo-video';
import { useCallback, useEffect, useMemo, useRef, useState, type ComponentRef } from 'react';
import {
  ActivityIndicator,
  Animated,
  AppState,
  FlatList,
  KeyboardAvoidingView,
  Modal,
  PanResponder,
  Platform,
  Pressable,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Avatar } from '@/components/ui/avatar';
import { Icon, type NombreIcono } from '@/components/ui/icon';
import { Colors, Fuentes, Radius, Spacing } from '@/constants/theme';
import { mensajeDeError } from '@/lib/datos/error';
import { tiempoRelativo } from '@/lib/formato';
import {
  actividadHistoria,
  fuenteHistoria,
  reaccionarHistoria,
  verHistoria,
  type Historia,
} from '@/lib/historias';
import { useAppStore } from '@/store/app-store';

type Props = {
  historias: Historia[];
  inicial: string;
  yo: string;
  cerrar: () => void;
  alVer: (h: Historia) => void;
  alBorrar: (h: Historia) => Promise<void>;
  configurar: () => void;
  responder: (h: Historia, texto: string) => Promise<void>;
  archivo?: boolean;
};

type Fuente = Awaited<ReturnType<typeof fuenteHistoria>>;
type Actividad = Awaited<ReturnType<typeof actividadHistoria>>;
const c = Colors.dark;
const DURACION_FOTO = 5000;
const PASO_MINIATURA = 80;

export function VisorHistorias(props: Props) {
  return <SesionHistorias key={`${props.yo}:${props.archivo}:${props.inicial}`} {...props} />;
}

function SesionHistorias({
  historias,
  inicial,
  yo,
  cerrar,
  alVer,
  alBorrar,
  configurar,
  responder,
  archivo = false,
}: Props) {
  const insets = useSafeAreaInsets();
  const perfiles = useAppStore((s) => s.usuarios);
  const [ruta, setRuta] = useState(inicial);
  const [panel, setPanel] = useState<'visor' | 'actividad' | 'confirmar'>('visor');
  const [borradas, setBorradas] = useState<string[]>([]);
  const [borrando, setBorrando] = useState(false);
  const [errorBorrado, setErrorBorrado] = useState('');
  const [reacciones, setReacciones] = useState<Record<string, boolean>>({});
  const [reaccionando, setReaccionando] = useState<Record<string, boolean>>({});
  const vistas = useRef(new Set<string>());
  const cambiosReaccion = useRef(new Set<string>());
  const lockBorrado = useRef(false);
  const [enPrimerPlano, setEnPrimerPlano] = useState(
    AppState.currentState == null || AppState.currentState === 'active',
  );
  const grupos = useMemo(() => {
    const grupos = new Map<string, Historia[]>();
    for (const h of historias) {
      if ((archivo && h.autor !== yo) || borradas.includes(h.ruta)) continue;
      const grupo = grupos.get(h.autor);
      if (grupo) grupo.push(h);
      else grupos.set(h.autor, [h]);
    }
    return grupos;
  }, [archivo, borradas, historias, yo]);
  const secuencia = useMemo(() => [...grupos.values()].flat(), [grupos]);
  const indice = secuencia.findIndex((h) => h.ruta === ruta);
  const actual = secuencia[indice];
  const propia = actual?.autor === yo;
  const mostrarActividad = propia && panel !== 'visor';
  const propias = grupos.get(yo) ?? [];
  const abrirActividad = useCallback(() => setPanel('actividad'), []);
  const siguiente = secuencia[indice + 1]?.ruta;
  const avanzar = useCallback(() => {
    if (siguiente) setRuta(siguiente);
    else cerrar();
  }, [cerrar, siguiente]);

  useEffect(() => {
    const sub = AppState.addEventListener('change', (estado) =>
      setEnPrimerPlano(estado === 'active'),
    );
    return () => sub.remove();
  }, []);

  function retroceder() {
    if (lockBorrado.current) return;
    if (panel === 'confirmar') setPanel('actividad');
    else if (panel === 'actividad') setPanel('visor');
    else cerrar();
  }

  function registrarVista(h: Historia) {
    if (h.autor === yo || h.vista || vistas.current.has(h.ruta)) return;
    vistas.current.add(h.ruta);
    void verHistoria(h).then(
      () => alVer(h),
      () => vistas.current.delete(h.ruta),
    );
  }

  async function reaccionar(h: Historia, activo: boolean) {
    if (cambiosReaccion.current.has(h.ruta)) return;
    cambiosReaccion.current.add(h.ruta);
    setReaccionando((estado) => ({ ...estado, [h.ruta]: true }));
    try {
      await reaccionarHistoria(h, activo);
      setReacciones((estado) => ({ ...estado, [h.ruta]: activo }));
    } finally {
      cambiosReaccion.current.delete(h.ruta);
      setReaccionando((estado) => ({ ...estado, [h.ruta]: false }));
    }
  }

  async function borrar(h: Historia) {
    if (h.autor !== yo || lockBorrado.current) return;
    lockBorrado.current = true;
    setBorrando(true);
    setErrorBorrado('');
    try {
      await alBorrar(h);
      const posicion = propias.findIndex((item) => item.ruta === h.ruta);
      const vecina = propias[posicion + 1] ?? propias[posicion - 1];
      setBorradas((rutas) => [...rutas, h.ruta]);
      setPanel('actividad');
      if (vecina) setRuta(vecina.ruta);
      else cerrar();
    } catch (error) {
      setErrorBorrado(mensajeDeError(error));
    } finally {
      lockBorrado.current = false;
      setBorrando(false);
    }
  }

  if (!actual) return null;
  const delAutor = grupos.get(actual.autor) ?? [];
  const persona = perfiles[actual.autor] ?? {
    id: actual.autor,
    nombreCompleto: propia ? 'Vos' : 'Amigo',
  };

  return (
    <Modal
      animationType="fade"
      presentationStyle="fullScreen"
      statusBarTranslucent
      navigationBarTranslucent
      onRequestClose={retroceder}>
      <StatusBar style="light" />
      <KeyboardAvoidingView
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
        style={[
          styles.pantalla,
          {
            paddingTop: insets.top,
            paddingBottom: insets.bottom,
            paddingLeft: insets.left,
            paddingRight: insets.right,
          },
        ]}>
        <View
          style={styles.flex}
          accessibilityElementsHidden={mostrarActividad}
          importantForAccessibility={mostrarActividad ? 'no-hide-descendants' : 'auto'}
          pointerEvents={mostrarActividad ? 'none' : 'auto'}>
          <HistoriaEnPantalla
            key={actual.ruta}
            historia={actual}
            historias={delAutor}
            persona={persona}
            propia={propia}
            pausada={mostrarActividad || !enPrimerPlano}
            corazon={reacciones[actual.ruta] ?? actual.corazon ?? false}
            reaccionando={!!reaccionando[actual.ruta]}
            alVer={() => registrarVista(actual)}
            anterior={indice > 0 ? () => setRuta(secuencia[indice - 1].ruta) : undefined}
            avanzar={avanzar}
            cerrar={cerrar}
            configurar={configurar}
            abrirActividad={abrirActividad}
            responder={(texto) => responder(actual, texto)}
            reaccionar={(activo) => reaccionar(actual, activo)}
          />
        </View>
        {mostrarActividad && (
          <View
            accessibilityViewIsModal
            style={[
              styles.actividad,
              {
                top: insets.top,
                bottom: insets.bottom,
                left: insets.left,
                right: insets.right,
              },
            ]}>
            <View style={styles.cabeceraActividad}>
              <BotonIcono
                nombre="atras"
                etiqueta="Volver a la historia"
                onPress={retroceder}
                disabled={borrando}
              />
              <Text accessibilityRole="header" style={[styles.titulo, styles.flex]}>
                Actividad
              </Text>
              <BotonIcono
                nombre="configuracion"
                etiqueta="Configurar historias"
                onPress={configurar}
                disabled={borrando}
              />
              <BotonIcono
                nombre="cerrar"
                etiqueta="Cerrar visor"
                onPress={cerrar}
                disabled={borrando}
              />
            </View>
            <View style={styles.tira}>
              <FlatList
                horizontal
                data={propias}
                keyExtractor={(h) => h.ruta}
                showsHorizontalScrollIndicator={false}
                initialScrollIndex={propias.findIndex((h) => h.ruta === actual.ruta)}
                getItemLayout={(_, index) => ({
                  length: PASO_MINIATURA,
                  offset: PASO_MINIATURA * index,
                  index,
                })}
                contentContainerStyle={styles.miniaturas}
                renderItem={({ item, index }) => (
                  <Miniatura
                    historia={item}
                    etiqueta={`Historia ${index + 1} de ${propias.length}`}
                    seleccionada={item.ruta === actual.ruta}
                    disabled={panel === 'confirmar'}
                    seleccionar={() => setRuta(item.ruta)}
                  />
                )}
              />
            </View>
            {panel === 'confirmar' ? (
              <View style={styles.confirmacion}>
                <Text accessibilityRole="header" style={styles.titulo}>
                  ¿Borrar esta historia?
                </Text>
                <Text style={styles.secundario}>Se van a borrar la historia y su actividad.</Text>
                {errorBorrado ? (
                  <Text accessibilityRole="alert" style={styles.error}>
                    {errorBorrado}
                  </Text>
                ) : null}
                <Pressable
                  accessibilityRole="button"
                  accessibilityState={{ disabled: borrando, busy: borrando }}
                  disabled={borrando}
                  onPress={() => void borrar(actual)}
                  style={styles.accionBorrar}>
                  <Text style={styles.error}>{borrando ? 'Borrando…' : 'Borrar historia'}</Text>
                </Pressable>
                <Pressable
                  accessibilityRole="button"
                  disabled={borrando}
                  onPress={retroceder}
                  style={styles.accionBorrar}>
                  <Text style={styles.lima}>Cancelar</Text>
                </Pressable>
              </View>
            ) : (
              <Vistas
                key={actual.ruta}
                historia={actual}
                confirmar={() => {
                  setErrorBorrado('');
                  setPanel('confirmar');
                }}
              />
            )}
          </View>
        )}
      </KeyboardAvoidingView>
    </Modal>
  );
}

type PropsPantalla = {
  historia: Historia;
  historias: Historia[];
  persona: { id: string; nombreCompleto: string };
  propia: boolean;
  pausada: boolean;
  corazon: boolean;
  reaccionando: boolean;
  alVer: () => void;
  anterior?: () => void;
  avanzar: () => void;
  cerrar: () => void;
  configurar: () => void;
  abrirActividad: () => void;
  responder: (texto: string) => Promise<void>;
  reaccionar: (activo: boolean) => Promise<void>;
};

function HistoriaEnPantalla({
  historia,
  historias,
  persona,
  propia,
  pausada,
  corazon,
  reaccionando,
  alVer,
  anterior,
  avanzar,
  cerrar,
  configurar,
  abrirActividad,
  responder,
  reaccionar,
}: PropsPantalla) {
  const fuente = useFuente(historia, false, !pausada);
  const [lista, setLista] = useState(false);
  const [fallo, setFallo] = useState(false);
  const [pausaManual, setPausaManual] = useState(false);
  const [silencio, setSilencio] = useState(Platform.OS === 'web');
  const [presionada, setPresionada] = useState(false);
  const [editando, setEditando] = useState(false);
  const [texto, setTexto] = useState('');
  const [enviando, setEnviando] = useState(false);
  const [aviso, setAviso] = useState<{ texto: string; error: boolean }>();
  const lockEnvio = useRef(false);
  const entrada = useRef<ComponentRef<typeof TextInput>>(null);
  const yaMostrada = useRef(false);
  const alMostrar = useCallback(() => setLista(true), []);
  const alFallar = useCallback(() => setFallo(true), []);
  const [progreso] = useState(() => new Animated.Value(0));
  const transcurrido = useRef(0);
  const detenida = pausada || pausaManual || presionada || editando || enviando || fallo;
  const posicion = historias.findIndex((h) => h.ruta === historia.ruta);
  const gesto = useMemo(
    () =>
      PanResponder.create({
        onMoveShouldSetPanResponderCapture: (_, { dx, dy }) =>
          propia && dy < -12 && -dy > Math.abs(dx),
        onPanResponderGrant: () => setPresionada(true),
        onPanResponderTerminate: () => setPresionada(false),
        onPanResponderRelease: (_, { dx, dy }) => {
          setPresionada(false);
          if (dy < -48 && -dy > Math.abs(dx)) abrirActividad();
        },
      }),
    [abrirActividad, propia],
  );

  useEffect(() => {
    if (!lista || pausada || yaMostrada.current) return;
    yaMostrada.current = true;
    alVer();
  }, [alVer, lista, pausada]);

  useEffect(() => {
    if (historia.tipo !== 'foto' || !lista || detenida) return;
    const desde = performance.now();
    const restante = DURACION_FOTO - transcurrido.current;
    const animacion = Animated.timing(progreso, {
      toValue: 1,
      duration: restante,
      useNativeDriver: true,
      isInteraction: false,
      easing: (t) => t,
    });
    const timer = setTimeout(avanzar, restante);
    animacion.start();
    return () => {
      clearTimeout(timer);
      animacion.stop();
      transcurrido.current = Math.min(
        DURACION_FOTO,
        transcurrido.current + performance.now() - desde,
      );
      progreso.setValue(transcurrido.current / DURACION_FOTO);
    };
  }, [avanzar, detenida, historia.tipo, lista, progreso]);

  async function enviar() {
    const mensaje = texto.trim();
    if (!mensaje || lockEnvio.current) return;
    lockEnvio.current = true;
    setEnviando(true);
    setAviso(undefined);
    try {
      await responder(mensaje);
      setTexto('');
      entrada.current?.blur();
      setAviso({ texto: 'Respuesta enviada.', error: false });
    } catch (error) {
      setAviso({ texto: mensajeDeError(error), error: true });
    } finally {
      lockEnvio.current = false;
      setEnviando(false);
    }
  }

  function cambiarReaccion() {
    setAviso(undefined);
    void reaccionar(!corazon).catch((error) => {
      setAviso({ texto: mensajeDeError(error), error: true });
    });
  }

  return (
    <>
      <View style={styles.escena}>
        <View style={styles.medio} {...gesto.panHandlers}>
          {fuente.valor && !fallo && (
            <View pointerEvents="none" style={StyleSheet.absoluteFill}>
              {historia.tipo === 'foto' ? (
                <Image
                  style={StyleSheet.absoluteFill}
                  source={fuente.valor}
                  cachePolicy="none"
                  contentFit="contain"
                  onDisplay={alMostrar}
                  onError={alFallar}
                />
              ) : (
                <VideoHistoria
                  fuente={fuente.valor}
                  detenida={detenida}
                  silencio={silencio}
                  alMostrar={alMostrar}
                  alFallar={alFallar}
                  alAvanzar={avanzar}
                  progreso={progreso}
                />
              )}
            </View>
          )}
          {!lista && !fallo && !fuente.error && (
            <ActivityIndicator accessibilityLabel="Cargando historia" color={c.text} />
          )}
          <View style={[StyleSheet.absoluteFill, styles.toques]}>
            <Pressable
              accessibilityRole="button"
              accessibilityLabel="Historia anterior"
              accessibilityElementsHidden={!anterior}
              importantForAccessibility={anterior ? 'auto' : 'no'}
              onPress={anterior}
              onPressIn={() => setPresionada(true)}
              onPressOut={() => setPresionada(false)}
              onLongPress={() => {}}
              style={styles.flex}
            />
            <Pressable
              accessibilityRole="button"
              accessibilityLabel="Siguiente historia"
              onPress={avanzar}
              onPressIn={() => setPresionada(true)}
              onPressOut={() => setPresionada(false)}
              onLongPress={() => {}}
              style={styles.flex}
            />
          </View>
          {(fuente.error || fallo) && (
            <View style={styles.medioError}>
              <Text accessibilityRole="alert" style={styles.texto}>
                No pudimos abrir esta historia.
              </Text>
              <Pressable
                accessibilityRole="button"
                style={styles.accion}
                onPress={() => {
                  setLista(false);
                  setFallo(false);
                  transcurrido.current = 0;
                  progreso.setValue(0);
                  fuente.reintentar();
                }}>
                <Text style={styles.lima}>Reintentar</Text>
              </Pressable>
            </View>
          )}
        </View>
        <View pointerEvents="box-none" style={styles.superior}>
          <View style={styles.barras}>
            {historias.map((h, i) => (
              <View key={h.ruta} style={styles.barra}>
                {i <= posicion && (
                  <Animated.View
                    style={[
                      StyleSheet.absoluteFill,
                      styles.relleno,
                      i === posicion && { transform: [{ scaleX: progreso }] },
                    ]}
                  />
                )}
              </View>
            ))}
          </View>
          <View style={styles.cabecera}>
            <Avatar persona={persona} size={34} />
            <View style={styles.identidad}>
              <Text numberOfLines={1} style={styles.fuerte}>
                {propia ? 'Tu historia' : persona.nombreCompleto}
              </Text>
              <Text numberOfLines={1} style={styles.secundario}>
                {tiempoRelativo(new Date(historia.creada).toISOString())}
              </Text>
            </View>
            <Pressable
              accessibilityRole="button"
              accessibilityLabel={pausaManual ? 'Reanudar historia' : 'Pausar historia'}
              onPress={() => setPausaManual((valor) => !valor)}
              style={({ pressed }) => [styles.icono, pressed && styles.presionado]}>
              <SymbolView
                name={
                  pausaManual
                    ? { ios: 'play.fill', android: 'play_arrow', web: 'play_arrow' }
                    : { ios: 'pause.fill', android: 'pause', web: 'pause' }
                }
                tintColor={c.text}
                size={20}
              />
            </Pressable>
            {historia.tipo === 'video' && (
              <Pressable
                accessibilityRole="button"
                accessibilityLabel={silencio ? 'Activar sonido' : 'Silenciar historia'}
                onPress={() => setSilencio((valor) => !valor)}
                style={({ pressed }) => [styles.icono, pressed && styles.presionado]}>
                <SymbolView
                  name={
                    silencio
                      ? { ios: 'speaker.slash.fill', android: 'volume_off', web: 'volume_off' }
                      : { ios: 'speaker.wave.2.fill', android: 'volume_up', web: 'volume_up' }
                  }
                  tintColor={c.text}
                  size={20}
                />
              </Pressable>
            )}
            {propia && (
              <BotonIcono
                nombre="configuracion"
                etiqueta="Configurar historias"
                onPress={configurar}
              />
            )}
            <BotonIcono nombre="cerrar" etiqueta="Cerrar visor" onPress={cerrar} />
          </View>
        </View>
      </View>
      {propia ? (
        <Pressable
          accessibilityRole="button"
          onPress={abrirActividad}
          style={({ pressed }) => [styles.abrirActividad, pressed && styles.presionado]}>
          <Icon nombre="subir" color={c.accent} size={18} />
          <Text style={styles.lima}>Actividad</Text>
        </Pressable>
      ) : (
        <View style={styles.compositor}>
          {aviso && (
            <Text accessibilityLiveRegion="polite" style={aviso.error ? styles.error : styles.lima}>
              {aviso.texto}
            </Text>
          )}
          <View style={styles.respuesta}>
            <View style={styles.campo}>
              <TextInput
                ref={entrada}
                accessibilityLabel="Responder a la historia"
                placeholder="Mandá un mensaje…"
                placeholderTextColor={c.textSecondary}
                style={styles.entrada}
                value={texto}
                editable={!enviando}
                onChangeText={setTexto}
                onFocus={() => setEditando(true)}
                onBlur={() => setEditando(false)}
                returnKeyType="send"
                submitBehavior="submit"
                onSubmitEditing={() => void enviar()}
              />
              {(!!texto.trim() || enviando) && (
                <BotonIcono
                  nombre="enviar"
                  etiqueta="Enviar respuesta"
                  color={c.accent}
                  disabled={enviando}
                  onPress={() => void enviar()}
                />
              )}
            </View>
            <BotonIcono
              nombre={corazon ? 'meGustaActivo' : 'meGusta'}
              etiqueta={corazon ? 'Quitar Me gusta' : 'Me gusta'}
              color={corazon ? c.accent : c.text}
              selected={corazon}
              disabled={!lista || reaccionando}
              onPress={cambiarReaccion}
            />
          </View>
        </View>
      )}
    </>
  );
}

function useFuente(historia: Historia, miniatura = false, habilitada = true) {
  const [original] = useState(historia);
  const [valor, setValor] = useState<Fuente>();
  const [error, setError] = useState(false);
  useEffect(() => {
    if (!habilitada || valor || error) return;
    let vigente = true;
    fuenteHistoria(original, miniatura).then(
      (fuente) => {
        if (vigente) setValor(fuente);
      },
      () => {
        if (vigente) setError(true);
      },
    );
    return () => {
      vigente = false;
    };
  }, [error, habilitada, miniatura, original, valor]);
  return {
    valor,
    error,
    reintentar() {
      setValor(undefined);
      setError(false);
    },
  };
}

function VideoHistoria({
  fuente,
  detenida,
  silencio,
  progreso,
  alMostrar,
  alFallar,
  alAvanzar,
}: {
  fuente: Fuente;
  detenida: boolean;
  silencio: boolean;
  progreso: Animated.Value;
  alMostrar: () => void;
  alFallar: () => void;
  alAvanzar: () => void;
}) {
  const player = useVideoPlayer(fuente, (p) => {
    p.timeUpdateEventInterval = 0.1;
    p.muted = silencio;
  });
  useEffect(() => {
    // Expo expone `muted` como una propiedad mutable del reproductor.
    // eslint-disable-next-line react-hooks/immutability
    player.muted = silencio;
  }, [player, silencio]);
  useEventListener(player, 'timeUpdate', ({ currentTime }) => {
    if (player.duration > 0) progreso.setValue(Math.min(1, currentTime / player.duration));
  });
  useEventListener(player, 'statusChange', ({ status }) => {
    if (status === 'error') alFallar();
  });
  const termino = useRef(false);
  useEventListener(player, 'playToEnd', () => {
    termino.current = true;
    if (!detenida) alAvanzar();
  });
  useEffect(() => {
    if (player.status === 'error') {
      alFallar();
      return;
    }
    if (detenida) player.pause();
    else if (termino.current) alAvanzar();
    else player.play();
  }, [alAvanzar, alFallar, detenida, player]);
  return (
    <VideoView
      player={player}
      style={StyleSheet.absoluteFill}
      contentFit="contain"
      nativeControls={false}
      surfaceType="textureView"
      onFirstFrameRender={alMostrar}
    />
  );
}

function Miniatura({
  historia,
  etiqueta,
  seleccionada,
  disabled,
  seleccionar,
}: {
  historia: Historia;
  etiqueta: string;
  seleccionada: boolean;
  disabled: boolean;
  seleccionar: () => void;
}) {
  const fuente = useFuente(historia, true);
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={etiqueta}
      accessibilityState={{ selected: seleccionada, disabled }}
      disabled={disabled}
      onPress={seleccionar}
      style={[styles.miniatura, seleccionada && styles.miniaturaActiva]}>
      <Icon nombre="galeria" color={c.textSecondary} />
      {fuente.valor && (
        <Image source={fuente.valor} cachePolicy="memory" style={StyleSheet.absoluteFill} />
      )}
      {historia.tipo === 'video' && (
        <View style={styles.marcaVideo}>
          <SymbolView
            name={{ ios: 'play.fill', android: 'play_arrow', web: 'play_arrow' }}
            tintColor={c.text}
            size={14}
          />
        </View>
      )}
    </Pressable>
  );
}

function Vistas({ historia, confirmar }: { historia: Historia; confirmar: () => void }) {
  const perfiles = useAppStore((s) => s.usuarios);
  const [original] = useState(historia);
  const [actividad, setActividad] = useState<Actividad>();
  const [error, setError] = useState('');
  const [intento, setIntento] = useState(0);
  useEffect(() => {
    let vigente = true;
    actividadHistoria(original).then(
      (datos) => {
        if (vigente) setActividad(datos);
      },
      (error) => {
        if (vigente) setError(mensajeDeError(error));
      },
    );
    return () => {
      vigente = false;
    };
  }, [intento, original]);
  const corazones = actividad?.filter((fila) => fila.corazon).length ?? 0;

  return (
    <View style={styles.flex}>
      <View style={styles.resumen}>
        <View style={styles.totales}>
          <Text accessibilityRole="header" style={styles.fuerte}>
            {actividad ? `Vista por ${actividad.length}` : 'Vista por'}
          </Text>
          {!!actividad && (
            <View style={styles.conteo} accessible accessibilityLabel={`${corazones} Me gusta`}>
              <Icon nombre="meGustaActivo" color={c.accent} size={16} />
              <Text style={styles.lima}>{corazones}</Text>
            </View>
          )}
        </View>
        <BotonIcono
          nombre="borrar"
          etiqueta="Borrar historia"
          color={c.danger}
          onPress={confirmar}
        />
      </View>
      {error ? (
        <View style={styles.estadoActividad}>
          <Text accessibilityRole="alert" style={styles.error}>
            {error}
          </Text>
          <Pressable
            accessibilityRole="button"
            style={styles.accion}
            onPress={() => {
              setError('');
              setIntento((valor) => valor + 1);
            }}>
            <Text style={styles.lima}>Reintentar</Text>
          </Pressable>
        </View>
      ) : actividad ? (
        <FlatList
          data={actividad}
          keyExtractor={(fila) => fila.persona}
          ListEmptyComponent={
            <Text style={styles.estadoActividad}>Todavía nadie vio esta historia.</Text>
          }
          renderItem={({ item }) => {
            const persona = perfiles[item.persona] ?? {
              id: item.persona,
              nombreCompleto: 'Persona de MotoYa',
            };
            return (
              <View
                style={styles.persona}
                accessible
                accessibilityLabel={`${persona.nombreCompleto}${item.corazon ? ', le gustó' : ''}`}>
                <Avatar persona={persona} />
                <Text style={[styles.texto, styles.flex]}>{persona.nombreCompleto}</Text>
                {item.corazon && <Icon nombre="meGustaActivo" color={c.accent} size={20} />}
              </View>
            );
          }}
        />
      ) : (
        <ActivityIndicator
          accessibilityLabel="Cargando actividad"
          style={styles.estadoActividad}
          color={c.accent}
        />
      )}
    </View>
  );
}

function BotonIcono({
  nombre,
  etiqueta,
  onPress,
  color = c.text,
  disabled = false,
  selected,
}: {
  nombre: NombreIcono;
  etiqueta: string;
  onPress: () => void;
  color?: string;
  disabled?: boolean;
  selected?: boolean;
}) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={etiqueta}
      accessibilityState={{ disabled, selected }}
      disabled={disabled}
      onPress={onPress}
      style={({ pressed }) => [styles.icono, (pressed || disabled) && styles.presionado]}>
      <Icon nombre={nombre} color={color} />
    </Pressable>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  pantalla: { flex: 1, backgroundColor: c.background },
  escena: {
    flex: 1,
    marginHorizontal: Spacing.half,
    borderRadius: Radius.medium,
    overflow: 'hidden',
    backgroundColor: '#080A08',
  },
  medio: { flex: 1, alignItems: 'center', justifyContent: 'center' },
  medioError: {
    alignItems: 'center',
    backgroundColor: c.card,
    padding: Spacing.four,
    borderRadius: Radius.small,
  },
  toques: { flexDirection: 'row' },
  superior: { position: 'absolute', top: 0, left: 0, right: 0 },
  barras: {
    flexDirection: 'row',
    gap: 3,
    paddingHorizontal: Spacing.two,
    paddingTop: Spacing.two,
    paddingBottom: Spacing.one,
    backgroundColor: '#0A0D0BA8',
  },
  barra: { flex: 1, height: 3, borderRadius: 2, overflow: 'hidden', backgroundColor: '#FFFFFF55' },
  relleno: { backgroundColor: c.text, transformOrigin: 'left center' },
  cabecera: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingLeft: Spacing.three,
    paddingRight: Spacing.one,
    paddingBottom: Spacing.one,
    backgroundColor: '#0A0D0BCF',
  },
  identidad: { flex: 1, marginLeft: Spacing.two },
  titulo: { color: c.text, fontSize: 20, fontFamily: Fuentes.bold, flexShrink: 1 },
  texto: { color: c.text, fontSize: 15, fontFamily: Fuentes.regular },
  fuerte: { color: c.text, fontSize: 15, fontFamily: Fuentes.bold },
  secundario: { color: c.textSecondary, fontSize: 13, fontFamily: Fuentes.regular },
  lima: { color: c.accent, fontSize: 14, fontFamily: Fuentes.semibold },
  error: { color: c.danger, fontSize: 14, fontFamily: Fuentes.regular },
  icono: { width: 44, height: 44, alignItems: 'center', justifyContent: 'center' },
  presionado: { opacity: 0.6 },
  accion: { minHeight: 44, justifyContent: 'center' },
  accionBorrar: {
    minHeight: 46,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: Radius.medium,
    borderWidth: 1,
    borderColor: c.border,
  },
  abrirActividad: {
    minHeight: 56,
    alignItems: 'center',
    justifyContent: 'center',
    gap: Spacing.half,
  },
  compositor: {
    gap: Spacing.one,
    paddingTop: Spacing.two,
    paddingBottom: Spacing.two,
    paddingHorizontal: Spacing.three,
  },
  respuesta: { flexDirection: 'row', alignItems: 'center', gap: Spacing.one },
  campo: {
    minHeight: 46,
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    borderRadius: Radius.pill,
    borderWidth: 1,
    borderColor: c.borderStrong,
  },
  entrada: {
    flex: 1,
    minHeight: 44,
    paddingHorizontal: Spacing.three,
    color: c.text,
    fontFamily: Fuentes.regular,
    fontSize: 16,
  },
  actividad: { position: 'absolute', backgroundColor: c.background },
  cabeceraActividad: {
    flexDirection: 'row',
    alignItems: 'center',
    minHeight: 52,
    paddingHorizontal: Spacing.one,
    gap: Spacing.one,
  },
  tira: { backgroundColor: c.card },
  miniaturas: { paddingVertical: Spacing.three, paddingHorizontal: Spacing.three },
  miniatura: {
    width: 72,
    height: 106,
    marginRight: 8,
    borderRadius: Radius.small,
    borderWidth: 2,
    borderColor: c.border,
    overflow: 'hidden',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: c.backgroundElement,
  },
  miniaturaActiva: { borderColor: c.accent },
  marcaVideo: {
    position: 'absolute',
    bottom: 4,
    right: 4,
    padding: 3,
    backgroundColor: c.background,
    borderRadius: Radius.small,
  },
  resumen: {
    flexDirection: 'row',
    alignItems: 'center',
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: c.border,
    paddingLeft: Spacing.four,
    paddingRight: Spacing.two,
  },
  totales: {
    flex: 1,
    flexDirection: 'row',
    flexWrap: 'wrap',
    alignItems: 'center',
    gap: Spacing.three,
  },
  conteo: { flexDirection: 'row', alignItems: 'center', gap: Spacing.one },
  persona: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.three,
    paddingHorizontal: Spacing.four,
    paddingVertical: Spacing.two,
  },
  estadoActividad: { margin: Spacing.four, color: c.textSecondary, fontFamily: Fuentes.regular },
  confirmacion: { padding: Spacing.four, gap: Spacing.three },
});
