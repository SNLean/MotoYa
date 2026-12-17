import { useFocusEffect } from 'expo-router';
import { type ComponentRef, useCallback, useEffect, useEffectEvent, useRef, useState } from 'react';
import {
  ActivityIndicator,
  BackHandler,
  Keyboard,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  TextInput,
  View,
} from 'react-native';
import Animated from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { ThemedText } from '@/components/themed-text';
import { Button } from '@/components/ui/button';
import { Icon } from '@/components/ui/icon';
import { APARECE, APARECE_ERROR, DESAPARECE } from '@/constants/movimiento';
import { Fuentes, Radius, Spacing } from '@/constants/theme';
import { usePresion } from '@/hooks/use-presion';
import { useTheme } from '@/hooks/use-theme';
import { buscarDireccion } from '@/lib/direcciones';
import { mensajeDeError } from '@/lib/datos/error';
import {
  cargarLugares,
  cambiarLugar,
  etiquetas,
  type TipoLugar,
  type DireccionPrivada,
  type Lugares,
} from '@/lib/datos/lugares-privados';
import { supabase } from '@/lib/supabase';
import { useAppStore } from '@/store/app-store';
import type { Coordenada } from '@/lib/paradas';
import { sugerirLugares, zonaDeBusqueda, type Lugar } from '@/lib/sugerencias-mapa';
import { formatearDistancia } from '@/lib/formato';

/**
 * «¿Adónde vas?», en la hoja de abajo de la pestaña Mapa. En el teléfono parece
 * un campo, pero es un botón: abre el buscador arriba de todo, donde el teclado
 * no lo tapa.
 */
export function CampoAdondeVas({ onAbrir }: { onAbrir: () => void }) {
  const c = useTheme();
  const presion = usePresion();

  return (
    <Animated.View style={presion.estilo}>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel="¿Adónde vas?"
        accessibilityHint="Abre el buscador de direcciones"
        onPress={onAbrir}
        onPressIn={presion.alApretar}
        onPressOut={presion.alSoltar}
        style={[styles.campo, { backgroundColor: c.card, borderColor: c.borderStrong }]}>
        <Icon nombre="buscar" color={c.textSecondary} size={20} />
        <ThemedText themeColor="textSecondary" style={styles.lleno}>
          ¿Adónde vas?
        </ThemedText>
      </Pressable>
    </Animated.View>
  );
}

type Props = {
  onElegirEnMapa?: () => void;
  etiquetaBusqueda?: string;
  ubicacion: Coordenada | null;
  onEncontrada: (nombre: string, coordenada: Coordenada, iniciarRuta?: boolean) => void;
  /** La flecha, «Seleccionar en el mapa» sin selector propio o el botón de volver. */
  onCerrar: () => void;
};

/** Los resultados viven solo mientras está abierto el buscador. */
export function BuscadorDeDirecciones(props: Props) {
  const yo = useAppStore((s) => s.yo?.id);
  return <Buscador key={yo} persona={yo} {...props} />;
}

function Buscador({
  persona,
  ubicacion,
  onEncontrada,
  onCerrar,
  onElegirEnMapa,
  etiquetaBusqueda,
}: Props & { persona?: string }) {
  const c = useTheme();
  const insets = useSafeAreaInsets();
  const [texto, setTexto] = useState('');
  const [buscando, setBuscando] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const campo = useRef<ComponentRef<typeof TextInput>>(null);
  const [lugares, setLugares] = useState<Lugares>();
  const [falloCarga, setFalloCarga] = useState(false);
  const [intento, reintentar] = useState(0);
  const [editando, editar] = useState<TipoLugar>();
  // undefined: eligiendo dirección. null: confirmando eliminación.
  const [cambio, confirmar] = useState<DireccionPrivada | null>();
  const [guardando, setGuardando] = useState(false);
  const ocupado = useRef(false);
  const titulo = editando
    ? `Dirección de ${etiquetas[editando]}`
    : (etiquetaBusqueda ?? '¿Adónde vas?');

  useEffect(() => {
    if (!persona || !supabase) return;
    let activo = true;
    cargarLugares(persona).then(
      (datos) => {
        if (activo) {
          setLugares(datos);
          setFalloCarga(false);
        }
      },
      () => {
        if (activo) setFalloCarga(true);
      },
    );
    return () => {
      activo = false;
    };
  }, [persona, intento]);

  function seleccionar(nombre: string, coordenada: Coordenada) {
    if (!editando) return onEncontrada(nombre, coordenada);
    Keyboard.dismiss();
    setTexto('');
    setError(null);
    confirmar({ nombre, coordenada });
  }

  function volver() {
    if (ocupado.current || buscando) return;
    if (!editando) return onCerrar();
    enviado.current = false;
    editar(undefined);
    confirmar(undefined);
    setTexto('');
    setResultado(undefined);
    setError(null);
  }

  async function guardar() {
    if (!persona || !editando || cambio === undefined || ocupado.current) return;
    ocupado.current = true;
    setGuardando(true);
    setError(null);
    try {
      await cambiarLugar(persona, editando, cambio);
      setLugares((prev) => ({ ...prev, [editando]: cambio ?? undefined }));
      editar(undefined);
      confirmar(undefined);
      setResultado(undefined);
    } catch (e) {
      setError(mensajeDeError(e));
    } finally {
      ocupado.current = false;
      setGuardando(false);
    }
  }
  const [resultado, setResultado] = useState<{
    consulta: string;
    lugares: Lugar[];
    fallo: boolean;
  }>();
  const consulta = texto.trim();
  const zona = zonaDeBusqueda(ubicacion);
  const posicionActual = useEffectEvent(() => ubicacion);
  const sugerencias = resultado?.consulta === consulta ? resultado : undefined;
  const pendiente = consulta.length >= 3 && !sugerencias;
  const vigente = useRef(false);
  const enviado = useRef(false);
  const alResolver = useEffectEvent((lugares: Lugar[]) => {
    if (!enviado.current) return;
    enviado.current = false;
    if (lugares.length) elegir(lugares[0]);
    else void buscarEnTelefono();
  });

  useFocusEffect(
    useCallback(() => {
      vigente.current = true;
      return () => {
        vigente.current = false;
        enviado.current = false;
      };
    }, []),
  );

  useEffect(() => {
    if (consulta.length < 3) return;
    const controlador = new AbortController();
    let activo = true;
    const demora = setTimeout(async () => {
      const limite = setTimeout(() => controlador.abort(), 6500);
      try {
        const lugares = await sugerirLugares(consulta, controlador.signal, posicionActual());
        if (activo) {
          setResultado({ consulta, lugares, fallo: false });
          alResolver(lugares);
        }
      } catch {
        if (activo) {
          setResultado({ consulta, lugares: [], fallo: true });
          alResolver([]);
        }
      } finally {
        clearTimeout(limite);
      }
    }, 350);
    return () => {
      activo = false;
      clearTimeout(demora);
      controlador.abort();
    };
  }, [consulta, zona]);

  function elegir(lugar: Lugar) {
    seleccionar([lugar.nombre, lugar.zona].filter(Boolean).join(', '), lugar.coordenada);
  }

  // En Android, el botón de volver cierra el buscador, no la app.
  const alVolver = useEffectEvent(() => {
    if (!vigente.current) return false;
    volver();
    return true;
  });
  useEffect(() => {
    const suscripcion = BackHandler.addEventListener('hardwareBackPress', alVolver);
    return () => suscripcion.remove();
  }, []);

  const buscar = () => {
    if (!consulta || buscando) return;
    if (pendiente) {
      enviado.current = true;
      return;
    }
    if (sugerencias?.lugares.length) return elegir(sugerencias.lugares[0]);
    void buscarEnTelefono();
  };
  const buscarEnTelefono = async () => {
    if (Platform.OS === 'web') return;
    setBuscando(true);
    setError(null);
    try {
      const coordenada = await buscarDireccion(texto);
      if (!vigente.current) return;
      if (coordenada) {
        seleccionar(texto.trim(), coordenada);
      } else {
        setError('No encontramos esa dirección. Probá con calle, número y ciudad.');
      }
    } catch {
      setError('No pudimos buscar la dirección. Revisá la conexión y probá de nuevo.');
    } finally {
      setBuscando(false);
    }
  };

  return (
    <Animated.View
      entering={APARECE}
      exiting={DESAPARECE}
      accessibilityViewIsModal
      style={[
        styles.pantalla,
        { backgroundColor: c.background, paddingTop: insets.top + Spacing.two },
      ]}>
      <View style={[styles.campo, { backgroundColor: c.card, borderColor: c.borderStrong }]}>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={
            editando ? 'Volver a mis lugares' : onElegirEnMapa ? 'Volver' : 'Volver al mapa'
          }
          onPress={volver}
          hitSlop={Spacing.two}
          style={styles.volver}>
          <Icon nombre="atras" color={c.text} size={22} />
        </Pressable>
        <TextInput
          ref={campo}
          autoFocus={!onElegirEnMapa}
          accessibilityLabel={titulo}
          accessibilityHint="Escribí una calle o lugar. Las sugerencias aparecen a partir de tres caracteres."
          placeholder={titulo}
          placeholderTextColor={c.textSecondary}
          value={texto}
          maxLength={160}
          submitBehavior="submit"
          onChangeText={(nuevo) => {
            enviado.current = false;
            setTexto(nuevo);
            setError(null);
          }}
          onSubmitEditing={buscar}
          returnKeyType="search"
          autoCorrect={false}
          editable={!buscando && cambio === undefined}
          style={[styles.lleno, styles.entrada, { color: c.text }]}
        />
        {buscando || pendiente ? <ActivityIndicator color={c.primary} size="small" /> : null}
      </View>

      <KeyboardAvoidingView
        style={styles.lleno}
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
        <ScrollView
          keyboardShouldPersistTaps="handled"
          keyboardDismissMode="on-drag"
          contentContainerStyle={{ paddingBottom: insets.bottom + Spacing.three }}>
          {!consulta &&
            !editando &&
            persona &&
            supabase &&
            (falloCarga ? (
              <Button
                variante="texto"
                titulo="Reintentar cargar mis lugares"
                onPress={() => {
                  setFalloCarga(false);
                  reintentar((n) => n + 1);
                }}
              />
            ) : !lugares ? (
              <ActivityIndicator color={c.primary} />
            ) : (
              (['hogar', 'trabajo'] as const).map((tipo) => {
                const guardado = lugares[tipo];
                const etiqueta = etiquetas[tipo];
                const configurar = () => {
                  editar(tipo);
                  setError(null);
                  campo.current?.focus();
                };
                return (
                  <View
                    key={tipo}
                    style={[styles.fila, { borderColor: c.border, paddingVertical: 0 }]}>
                    <Pressable
                      accessibilityRole="button"
                      accessibilityHint={
                        !guardado
                          ? 'Configurar dirección'
                          : onElegirEnMapa
                            ? 'Usar en el recorrido'
                            : 'Iniciar ruta desde tu ubicación'
                      }
                      onPress={() =>
                        guardado ? onEncontrada(etiqueta, guardado.coordenada, true) : configurar()
                      }
                      style={({ pressed }) => [styles.acceso, pressed && { opacity: 0.6 }]}>
                      <View style={[styles.iconoFila, { backgroundColor: c.primarySoft }]}>
                        <Icon
                          nombre={tipo === 'hogar' ? 'inicio' : 'trabajo'}
                          color={c.onPrimarySoft}
                          size={20}
                        />
                      </View>
                      <View style={styles.lleno}>
                        <ThemedText type="defaultBold">
                          {guardado && !onElegirEnMapa ? `Ir a ${etiqueta}` : etiqueta}
                        </ThemedText>
                        <ThemedText type="small" themeColor="textSecondary" numberOfLines={1}>
                          {guardado?.nombre ?? 'Configurar dirección'}
                        </ThemedText>
                      </View>
                    </Pressable>
                    {guardado && (
                      <Pressable
                        accessibilityRole="button"
                        accessibilityLabel={`Editar ${etiqueta}`}
                        onPress={configurar}
                        style={styles.editar}>
                        <Icon nombre="editar" color={c.textSecondary} size={18} />
                      </Pressable>
                    )}
                  </View>
                );
              })
            ))}
          {editando && cambio !== undefined && (
            <View style={{ gap: Spacing.three }}>
              <ThemedText type="subtitle">
                {cambio
                  ? `Guardar como ${etiquetas[editando]}`
                  : `¿Eliminar ${etiquetas[editando]}?`}
              </ThemedText>
              <ThemedText>{cambio?.nombre ?? lugares?.[editando]?.nombre}</ThemedText>
              {cambio && (
                <ThemedText type="small" themeColor="textSecondary">
                  La dirección y el punto del mapa se guardarán en tu cuenta. Solo vos podés verlos
                  en MotoYa.
                </ThemedText>
              )}
              <Button
                titulo={cambio ? 'Guardar' : 'Eliminar'}
                variante={cambio ? 'primario' : 'peligro'}
                cargando={guardando}
                onPress={guardar}
              />
              <Button
                titulo="Cancelar"
                variante="texto"
                deshabilitado={guardando}
                onPress={volver}
              />
            </View>
          )}
          {editando && !consulta && cambio === undefined && lugares?.[editando] && (
            <View style={{ gap: Spacing.two }}>
              <ThemedText>{lugares[editando]?.nombre}</ThemedText>
              <Button
                variante="texto"
                titulo={`Eliminar ${etiquetas[editando]}`}
                icono="borrar"
                onPress={() => {
                  Keyboard.dismiss();
                  confirmar(null);
                }}
              />
            </View>
          )}
          {error ? (
            <Animated.View entering={APARECE_ERROR}>
              <ThemedText type="small" themeColor="danger" accessibilityLiveRegion="polite">
                {error}
              </ThemedText>
            </Animated.View>
          ) : sugerencias && !sugerencias.lugares.length ? (
            <ThemedText type="small" themeColor="textSecondary" accessibilityLiveRegion="polite">
              {sugerencias.fallo
                ? 'No pudimos cargar las sugerencias.'
                : 'Sin coincidencias. Probá agregando la ciudad.'}
              {Platform.OS !== 'web' ? ' Tocá Buscar para probar con el teléfono.' : ''}
            </ThemedText>
          ) : null}
          {sugerencias?.lugares.map((lugar) => (
            <Pressable
              key={`${lugar.nombre}, ${lugar.zona}`}
              accessibilityRole="button"
              onPress={() => elegir(lugar)}
              style={({ pressed }) => [
                styles.fila,
                { borderColor: c.border },
                pressed && { backgroundColor: c.backgroundElement },
              ]}>
              <View style={[styles.iconoFila, { backgroundColor: c.backgroundElement }]}>
                <Icon nombre="origen" color={c.primary} size={20} />
              </View>
              <View style={styles.lleno}>
                <ThemedText type="defaultBold" numberOfLines={2}>
                  {lugar.nombre}
                </ThemedText>
                {(!!lugar.zona || lugar.metros !== undefined) && (
                  <ThemedText type="small" themeColor="textSecondary" numberOfLines={2}>
                    {[
                      lugar.metros !== undefined ? formatearDistancia(lugar.metros) : null,
                      lugar.zona,
                    ]
                      .filter(Boolean)
                      .join(' · ')}
                  </ThemedText>
                )}
              </View>
            </Pressable>
          ))}
          {!editando && (
            <Pressable
              accessibilityRole="button"
              accessibilityHint="Abre el mapa para marcar un punto"
              onPress={onElegirEnMapa ?? onCerrar}
              style={({ pressed }) => [
                styles.fila,
                { borderColor: c.border },
                pressed && { backgroundColor: c.backgroundElement },
              ]}>
              <View style={[styles.iconoFila, { backgroundColor: c.primarySoft }]}>
                <Icon nombre="mapa" color={c.onPrimarySoft} size={20} />
              </View>
              <View style={styles.lleno}>
                <ThemedText type="defaultBold">Seleccionar en el mapa</ThemedText>
                <ThemedText type="small" themeColor="textSecondary">
                  {Platform.OS === 'web'
                    ? 'Hacé clic en el punto que quieras usar.'
                    : 'Mantené apretado el punto que quieras usar.'}
                </ThemedText>
              </View>
            </Pressable>
          )}
          {cambio === undefined && (
            <ThemedText
              type="caption"
              themeColor="textSecondary"
              style={{ marginVertical: Spacing.two }}>
              {consulta.length < 3
                ? 'MotoYa recibe el texto y, si permitiste la ubicación, tu zona aproximada para sugerir lugares cercanos.'
                : '© OpenStreetMap contributors · Photon'}
            </ThemedText>
          )}
          {onElegirEnMapa && !editando && (
            <ThemedText type="small" themeColor="textSecondary">
              Al completar la ruta, enviamos los puntos al proveedor de rutas en la Unión Europea.
              Elegí lugares públicos para compartir.
            </ThemedText>
          )}
        </ScrollView>
      </KeyboardAvoidingView>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  acceso: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.three,
    paddingVertical: Spacing.three,
  },
  editar: { width: 44, height: 44, alignItems: 'center', justifyContent: 'center' },
  pantalla: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    paddingHorizontal: Spacing.three,
    gap: Spacing.three,
  },
  campo: {
    minHeight: 48,
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.two,
    paddingHorizontal: Spacing.three,
    borderRadius: Radius.pill,
    borderWidth: 1.5,
    borderColor: 'transparent',
  },
  volver: {
    width: 32,
    height: 44,
    marginLeft: -Spacing.two,
    alignItems: 'center',
    justifyContent: 'center',
  },
  lleno: {
    flex: 1,
  },
  entrada: {
    minHeight: 44,
    fontFamily: Fuentes.regular,
    fontSize: 16,
  },
  fila: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.three,
    paddingVertical: Spacing.three,
    borderBottomWidth: 1,
  },
  iconoFila: {
    width: 36,
    height: 36,
    borderRadius: 18,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
