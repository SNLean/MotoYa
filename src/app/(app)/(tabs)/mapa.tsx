import type { LocationObject, LocationPermissionResponse } from 'expo-location';
import { Tabs } from 'expo-router/js-tabs';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { CrearRecorrido } from '@/components/mapa/crear-recorrido';
import { useGrabarRecorrido } from '@/hooks/use-grabar-recorrido';
import { useAppStore } from '@/store/app-store';
import {
  armarRutaCompartida,
  cercaDe,
  sumarAlRecorrido,
  type RutaCompartida,
} from '@/lib/ruta-compartida';
import { useEstiloBarra } from '@/components/boton-mapa';
import { useEffect, useEffectEvent, useMemo, useState } from 'react';
import { posicionEstable } from '@/components/mapa/comun';
import { Alert, Linking, LogBox, Platform, Pressable, StyleSheet, View } from 'react-native';
import Animated, { useReducedMotion } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { BuscadorDeDirecciones, CampoAdondeVas } from '@/components/mapa/buscador-de-direcciones';
import { CargandoElMapa } from '@/components/mapa/cargando-el-mapa';
import { HojaDelMapa } from '@/components/mapa/hoja-del-mapa';
import { Indicacion } from '@/components/mapa/indicacion';
import { avisosDelRecorrido, inicioDelRecorrido, navegacionEnRuta } from '@/lib/indicaciones';
import { DetalleVial, ReporteVial } from '@/components/mapa/reporte-vial';
import { useAlertasViales } from '@/hooks/use-alertas-viales';
import { supabase } from '@/lib/supabase';
import { Mapa } from '@/components/mapa/mapa';
import {
  CabeceraDeRuta,
  DetalleRecorrido,
  PanelDeDestino,
} from '@/components/mapa/panel-de-destino';
import { ThemedText } from '@/components/themed-text';
import { Button } from '@/components/ui/button';
import { Icon } from '@/components/ui/icon';
import { APARECE, DESAPARECE } from '@/constants/movimiento';
import { Radius, Spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';
import { useUbicacion } from '@/hooks/use-ubicacion';
import { tramosDeLaRuta, type Coordenada, type Parada, type Tramos } from '@/lib/paradas';
import { crearTurnos, ErrorDeRuta, hayRutaPorLasCalles, pedirRuta, type Ruta } from '@/lib/ruta';

/**
 * Error conocido de Expo 58 en el iPhone (expo/expo#52503 y #54028): al montar
 * un componente DOM le manda los datos a la vista web antes de que exista, no
 * atrapa el error y los vuelve a mandar cuando la vista está lista. El mapa anda
 * igual; solo se oculta ese aviso, y solo ese. Sacarlo cuando Expo lo arregle.
 */
LogBox.ignoreLogs(["Unable to find the 'DomWebView' view with tag"]);

/**
 * Pestaña Mapa: tu ubicación y, abajo, la hoja «¿Adónde vas?». Al elegir un
 * destino (mantener apretado el mapa, un clic en la web o buscar la dirección)
 * la hoja ofrece una sola opción, «Ir hacia», y con eso traza la ruta en moto
 * desde donde estás (decisión docs/decisiones/0018). En el teléfono, tocar
 * «¿Adónde vas?» abre el buscador. Hogar, Trabajo y los avisos viales requieren
 * confirmación explícita antes de guardar una ubicación.
 */
export default function MapaScreen() {
  const router = useRouter();
  const { recorrido, desde } = useLocalSearchParams<{ recorrido?: string; desde?: string }>();
  const [acceso, setAcceso] = useState<'gps' | 'calculando' | 'unido' | 'inicio' | null>(null);
  const [abierta, abrir] = useState<string | null>(null);
  const compartida = useAppStore((s) =>
    abierta ? s.publicaciones.find((p) => p.id === abierta)?.ruta : undefined,
  );
  const [crear, setCrear] = useState<'grabar' | RutaCompartida | null>(null);
  const grabacion = useGrabarRecorrido();
  const barra = useEstiloBarra();
  const [ampliada, ampliar] = useState(false);
  const [calleMapa, setCalleMapa] = useState('');
  const [avance, setAvance] = useState(0);
  const { permiso, pedirPermiso, ubicacion, velocidad, lecturaActual, gpsParaNavegar } =
    useUbicacion();
  const { alertas, actualizar, error: falloAlertas } = useAlertasViales();
  const [reporte, setReporte] = useState<LocationObject | null>();
  const [seleccion, setSeleccion] = useState<string[]>([]);
  const detalles = alertas.filter((a) => seleccion.includes(a.id));
  async function reportar() {
    if (!permiso?.granted) {
      setAvisoCerrado(false);
      if (!permiso?.canAskAgain || !(await pedirPermiso()).granted) return;
    }
    setReporte(lecturaActual());
  }
  const sinMovimiento = useReducedMotion();
  const insets = useSafeAreaInsets();
  const [invertida, setInvertida] = useState(false);
  const [altoSuperior, setAltoSuperior] = useState(0);
  const [destino, setDestino] = useState<Parada | null>(null);
  const [yendo, setYendo] = useState(false);
  const [ruta, setRuta] = useState<Ruta | null>(null);
  const [vistaAerea, setVistaAerea] = useState(false);
  const [conductor, fijarConductor] = useState<ReturnType<typeof posicionEstable>>(null);
  const [verOpciones, setVerOpciones] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [reintentable, setReintentable] = useState(false);
  const [hojaAbierta, setHojaAbierta] = useState(true);
  const [altoDeLaHoja, setAltoDeLaHoja] = useState(0);
  const [avisoCerrado, setAvisoCerrado] = useState(false);
  const [buscando, setBuscando] = useState(false);
  const [mapaListo, setMapaListo] = useState(false);
  // Cada cambio de destino y cada pedido de ruta sacan un turno: solo vale la
  // respuesta del último. Una que llega tarde, de un destino viejo, se descarta.
  const [turnos] = useState(crearTurnos);

  const olvidarRuta = () => {
    setAcceso(null);
    abrir(null);
    ampliar(false);
    setAvance(0);
    setCalleMapa('');
    turnos.nuevo();
    setRuta(null);
    setVistaAerea(false);
    fijarConductor(null);
    setVerOpciones(false);
    setError(null);
    setReintentable(false);
  };

  const prepararDestino = (iniciarRuta = false) => {
    olvidarRuta();
    if (iniciarRuta) {
      setInvertida(false);
      irHacia();
    } else {
      setYendo(false);
    }
    setHojaAbierta(true);
  };

  const encontrada = (nombre: string, coordenada: Coordenada, iniciarRuta = false) => {
    setBuscando(false);
    setDestino({ nombre, coordenada });
    prepararDestino(iniciarRuta);
  };

  const cerrar = () => {
    setHojaAbierta(true);
    olvidarRuta();
    setDestino(null);
    setInvertida(false);
    setYendo(false);
  };

  const irHacia = () => {
    setYendo(true);
    // Sin tu ubicación no hay desde dónde salir: vuelve el aviso para darla.
    if (!ubicacion) setAvisoCerrado(false);
  };

  const tramos =
    yendo && destino && !abierta ? tramosDeLaRuta(ubicacion, [destino], invertida) : null;
  // Con origen y destino, mientras no hay ruta ni error, el pedido está en camino.
  const cargando =
    !error &&
    (acceso === 'calculando' || (hayRutaPorLasCalles && tramos !== null && ruta === null));

  // El estado cambia recién con la respuesta: mientras tanto, `cargando` sale solo.
  const trazar = (paraTrazar: Tramos) => {
    const turno = turnos.nuevo();
    pedirRuta(paraTrazar).then(
      (nueva) => {
        if (turnos.esElUltimo(turno)) setRuta(nueva);
      },
      (e: unknown) => {
        if (!turnos.esElUltimo(turno)) return;
        setError(e instanceof ErrorDeRuta ? e.message : new ErrorDeRuta('red').message);
        setReintentable(true);
      },
    );
  };

  const reintentar = () => {
    if (abierta) {
      setError(null);
      setReintentable(false);
      setAcceso('gps');
      return;
    }
    if (!tramos) return;
    setError(null);
    setReintentable(false);
    trazar(tramos);
  };

  // Un destino guardado puede reemplazar otro sin salir de navegación.
  // Las actualizaciones de GPS y del nombre del destino no repiten el pedido.
  const trazarSola = useEffectEvent(() => {
    if (hayRutaPorLasCalles && tramos) trazar(tramos);
  });
  const hayUbicacion = ubicacion !== null;
  const abrirPublicacion = useEffectEvent((id: string) => {
    const trazado = useAppStore.getState().publicaciones.find((p) => p.id === id)?.ruta;
    router.setParams({ recorrido: undefined, desde: undefined });
    if (!trazado) {
      Alert.alert('La ruta ya no está disponible.');
      return;
    }
    const fin = trazado.paradas[trazado.paradas.length - 1];
    encontrada(fin.nombre, fin.coordenada);
    setInvertida(false);
    abrir(id);
    setAvisoCerrado(false);
    if (desde === 'gps') {
      setAcceso('gps');
    } else {
      setAcceso('inicio');
      setRuta(trazado);
    }
    setYendo(true);
    setVistaAerea(false);
  });
  const cerrarCompartida = useEffectEvent(cerrar);
  useEffect(() => {
    // Esperar a que Router termine el cambio de pestaña antes de consumir el parámetro.
    if (!recorrido && (!abierta || compartida)) return;
    const frame = requestAnimationFrame(() => {
      if (recorrido) abrirPublicacion(recorrido);
      else cerrarCompartida();
    });
    return () => cancelAnimationFrame(frame);
  }, [abierta, compartida, recorrido, desde]);
  const conectar = useEffectEvent(async () => {
    if (!gpsParaNavegar || !compartida || acceso !== 'gps' || recorrido) return;
    const turno = turnos.nuevo();
    setAcceso('calculando');
    try {
      const nueva = await sumarAlRecorrido(compartida, gpsParaNavegar, pedirRuta);
      if (!turnos.esElUltimo(turno)) return;
      setRuta(nueva);
      setAcceso('unido');
    } catch (e) {
      if (!turnos.esElUltimo(turno)) return;
      setError(e instanceof Error ? e.message : new ErrorDeRuta('red').message);
      setReintentable(true);
    }
  });
  const gpsListo = !!gpsParaNavegar;
  useEffect(() => {
    if (acceso !== 'gps' || !gpsListo || recorrido || !compartida) return;
    const frame = requestAnimationFrame(() => void conectar());
    return () => cancelAnimationFrame(frame);
  }, [acceso, gpsListo, recorrido, compartida]);
  useEffect(() => {
    if (yendo) trazarSola();
  }, [yendo, hayUbicacion, invertida, destino?.coordenada]);

  const mostrarAviso = permiso !== null && !permiso.granted && !avisoCerrado;
  const panelVial = reporte !== undefined || detalles.length > 0;
  const lectura = mapaListo && permiso?.granted ? velocidad : undefined;
  const siguiendo = yendo && !invertida && !!ruta && !!permiso?.granted;
  const enSalida =
    acceso === 'inicio' && ruta && gpsParaNavegar && cercaDe(ruta.puntos[0], gpsParaNavegar);
  if (enSalida) setAcceso(null);
  const navegacion = useMemo(
    () =>
      siguiendo && ruta && gpsParaNavegar && acceso !== 'inicio'
        ? navegacionEnRuta(ruta, gpsParaNavegar)
        : null,
    [siguiendo, ruta, gpsParaNavegar, acceso],
  );
  const estable = posicionEstable(conductor, navegacion?.conductor ?? null, siguiendo);
  if (estable !== conductor) fijarConductor(estable);
  const inicio = useMemo(
    () => (siguiendo && ruta && !estable ? inicioDelRecorrido(ruta) : null),
    [siguiendo, ruta, estable],
  );
  const paso = navegacion?.paso ?? (abierta ? null : inicio?.paso);
  const pausa =
    siguiendo && !navegacion ? (gpsParaNavegar ? 'Fuera de la ruta' : 'Buscando GPS…') : null;
  const conBanda =
    acceso === 'inicio' && siguiendo
      ? 'Acercate al punto de salida'
      : (paso ?? pausa ?? (siguiendo ? (abierta ? 'Seguí el trazado' : 'En camino') : null));
  const progreso = navegacion?.progreso ?? avance;
  if (progreso !== avance) setAvance(progreso);
  const calle = navegacion ? calleMapa || navegacion.calle : '';
  const avisos = useMemo(
    () => (ruta && ampliada ? avisosDelRecorrido(ruta, alertas) : []),
    [ruta, ampliada, alertas],
  );
  const expandida = !!ruta && ampliada;
  const continuar = () => {
    ampliar(false);
    setVistaAerea(false);
  };

  return (
    <View style={styles.pantalla}>
      {/* Con el buscador abierto, el campo va arriba de todo, sin el título. */}
      <Tabs.Screen
        options={{
          headerShown: !buscando && !destino,
          tabBarStyle: ruta ? { display: 'none' } : barra,
        }}
      />
      <Mapa
        marcas={alertas.map(({ id, tipo, latitud, longitud }) => ({ id, tipo, latitud, longitud }))}
        onVerAlertas={async (ids) => setSeleccion(ids)}
        onCalle={async (nombre) => setCalleMapa(nombre)}
        ubicacion={ubicacion}
        destino={destino}
        yendo={yendo && (!abierta || !!ruta)}
        ruta={ruta?.puntos ?? null}
        vistaAerea={vistaAerea}
        conductor={vistaAerea ? null : estable}
        inicio={vistaAerea ? null : (inicio?.conductor ?? null)}
        sinMovimiento={sinMovimiento}
        setDestino={setDestino}
        alMarcar={prepararDestino}
        onListo={async () => setMapaListo(true)}
        margenAbajo={altoDeLaHoja}
        margenArriba={
          conBanda
            ? altoSuperior
            : vistaAerea
              ? insets.top
              : destino || mostrarAviso
                ? (destino ? insets.top : 0) + Spacing.three + altoSuperior
                : 0
        }
      />
      {/* Hasta que se ven las calles. La hoja queda encima: se puede buscar igual. */}
      {mapaListo ? null : <CargandoElMapa margenAbajo={altoDeLaHoja} />}
      {conBanda || (!vistaAerea && (destino || mostrarAviso)) ? (
        <View
          style={[
            styles.arriba,
            conBanda
              ? { top: 0, left: 0, right: 0 }
              : destino && { top: insets.top + Spacing.three },
          ]}
          onLayout={(e) => setAltoSuperior(e.nativeEvent.layout.height)}
          pointerEvents="box-none">
          {conBanda && destino && (
            <Indicacion
              paso={conBanda}
              desdeInicio={!!inicio}
              destino={destino.nombre}
              compacta={vistaAerea}
              expandida={verOpciones}
              onPress={() => setVerOpciones((v) => !v)}
            />
          )}
          {destino && (!conBanda || verOpciones) && (
            <CabeceraDeRuta
              nombre={destino.nombre}
              invertida={invertida}
              onCerrar={cerrar}
              onEditar={() => setBuscando(true)}
              origen={
                acceso && acceso !== 'inicio' ? 'Tu ubicación' : compartida?.paradas[0].nombre
              }
              onInvertir={
                abierta
                  ? undefined
                  : () => {
                      olvidarRuta();
                      setInvertida((actual) => !actual);
                    }
              }
            />
          )}
          {mostrarAviso && (
            <AvisoDeUbicacion
              permiso={permiso}
              onPedir={pedirPermiso}
              onCerrar={() => setAvisoCerrado(true)}
            />
          )}
        </View>
      ) : null}
      <HojaDelMapa
        key={ruta ? 'recorrido' : 'busqueda'}
        inferior={ruta ? insets.bottom : 0}
        calle={!panelVial && !vistaAerea ? calle : ''}
        detalle={
          ruta && destino ? (
            <DetalleRecorrido
              ruta={ruta}
              destino={invertida ? 'Tu ubicación' : destino.nombre}
              calle={calle}
              progreso={progreso}
              avisos={avisos}
              compartida={compartida}
              onCompartir={
                !abierta && ruta.puntos.length >= 2
                  ? () => {
                      try {
                        setCrear(
                          armarRutaCompartida(
                            'planificada',
                            ruta.puntos,
                            [],
                            ruta.distanciaMetros,
                            ruta.duracionSegundos,
                          ),
                        );
                      } catch {
                        Alert.alert('No pudimos preparar esta ruta para compartir.');
                      }
                    }
                  : undefined
              }
              fallo={!!falloAlertas}
              onDetener={cerrar}
              onContinuar={continuar}
              onAviso={(id) => setSeleccion([id])}
            />
          ) : null
        }
        onReportar={
          mapaListo && supabase && !panelVial && !vistaAerea && !expandida ? reportar : undefined
        }
        abierta={ruta ? ampliada : hojaAbierta}
        onCambiar={ruta ? ampliar : setHojaAbierta}
        onAltoVisible={setAltoDeLaHoja}
        velocidad={panelVial || vistaAerea ? undefined : lectura}>
        {destino ? (
          <PanelDeDestino
            progreso={progreso}
            onBuscar={() => {
              ampliar(false);
              setBuscando(true);
            }}
            vistaAerea={vistaAerea}
            onCambiarVista={() => {
              ampliar(false);
              setVistaAerea((actual) => !actual);
            }}
            yendo={yendo}
            ruta={ruta}
            cargando={cargando}
            error={acceso === 'gps' && permiso?.granted ? 'Buscando una señal GPS precisa…' : error}
            sinUbicacion={acceso === 'gps' ? !permiso?.granted : !hayUbicacion && !abierta}
            porLasCalles={!!abierta || hayRutaPorLasCalles}
            onIrHacia={irHacia}
            onReintentar={reintentable ? reintentar : undefined}
          />
        ) : (
          <CampoAdondeVas onAbrir={() => setBuscando(true)} />
        )}
        {grabacion.grabando && (
          <View style={{ flexDirection: 'row', alignItems: 'center' }}>
            <Button
              compacto
              variante="secundario"
              style={{ flex: 1 }}
              titulo={`Finalizar · ${(grabacion.metros / 1000).toFixed(2)} km`}
              onPress={() => {
                const grabada = grabacion.detener();
                if (grabada) setCrear(grabada);
                else Alert.alert('Faltan puntos GPS para compartir el recorrido.');
              }}
            />
            <Button compacto variante="texto" titulo="Descartar" onPress={grabacion.cancelar} />
          </View>
        )}
        {grabacion.error && (
          <ThemedText type="small" accessibilityLiveRegion="polite">
            {grabacion.error}
          </ThemedText>
        )}
      </HojaDelMapa>
      {crear && (
        <CrearRecorrido
          inicial={crear}
          ubicacion={ubicacion}
          cerrar={() => setCrear(null)}
          grabar={() => {
            setCrear(null);
            void grabacion.iniciar();
          }}
        />
      )}
      {falloAlertas && !buscando && !expandida && (
        <Pressable
          onPress={actualizar}
          accessibilityRole="button"
          style={{
            position: 'absolute',
            bottom: altoDeLaHoja + 16,
            alignSelf: 'center',
            backgroundColor: '#222',
            padding: 8,
            borderRadius: 12,
          }}>
          <ThemedText type="caption" style={{ color: 'white' }}>
            Reintentar avisos
          </ThemedText>
        </Pressable>
      )}
      {reporte !== undefined && (
        <ReporteVial
          velocidad={lectura}
          lectura={reporte}
          cerrar={() => setReporte(undefined)}
          actualizar={actualizar}
        />
      )}
      {!!detalles.length && (
        <DetalleVial
          velocidad={lectura}
          alertas={detalles}
          cerrar={() => setSeleccion([])}
          actualizar={actualizar}
        />
      )}
      {buscando ? (
        <BuscadorDeDirecciones
          ubicacion={ubicacion}
          onEncontrada={encontrada}
          onCerrar={() => setBuscando(false)}
        />
      ) : null}
    </View>
  );
}

/** Pide la ubicación con el motivo a la vista, antes del cartel del sistema. */
function AvisoDeUbicacion({
  permiso,
  onPedir,
  onCerrar,
}: {
  permiso: LocationPermissionResponse;
  onPedir: () => void;
  onCerrar: () => void;
}) {
  const c = useTheme();
  const bloqueado = !permiso.canAskAgain;
  const texto = !bloqueado
    ? 'Para mostrarte en el mapa y calcular rutas mientras usás la app. Si publicás un aviso vial, la comunidad verá ese punto y tu nombre.'
    : Platform.OS === 'web'
      ? 'Permití la ubicación en el navegador para verte en el mapa.'
      : 'Permití la ubicación en los ajustes del teléfono para verte en el mapa.';

  return (
    <Animated.View
      entering={APARECE}
      exiting={DESAPARECE}
      style={[styles.aviso, { backgroundColor: c.card, borderColor: c.border }]}>
      <View style={styles.filaAviso}>
        <View style={[styles.iconoAviso, { backgroundColor: c.primarySoft }]}>
          <Icon nombre="miUbicacion" color={c.onPrimarySoft} size={20} />
        </View>
        <View style={styles.textoAviso}>
          <ThemedText type="smallBold">Usá tu ubicación</ThemedText>
          <ThemedText type="caption" themeColor="textSecondary">
            {texto}
          </ThemedText>
        </View>
      </View>
      <View style={styles.botonesAviso}>
        {!bloqueado ? (
          <Button titulo="Usar mi ubicación" compacto onPress={onPedir} />
        ) : Platform.OS === 'web' ? null : (
          <Button titulo="Abrir ajustes" compacto onPress={() => Linking.openSettings()} />
        )}
        <Button titulo="Ahora no" variante="texto" compacto onPress={onCerrar} />
      </View>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  pantalla: {
    flex: 1,
    // La hoja escondida baja por debajo del borde: no se ve sobre la barra de abajo.
    overflow: 'hidden',
  },
  arriba: {
    position: 'absolute',
    top: Spacing.three,
    left: Spacing.three,
    right: Spacing.three,
    gap: Spacing.two,
  },
  aviso: {
    borderWidth: 1,
    borderRadius: Radius.medium,
    padding: Spacing.three,
    gap: Spacing.two,
  },
  filaAviso: {
    flexDirection: 'row',
    gap: Spacing.two,
  },
  iconoAviso: {
    width: 36,
    height: 36,
    borderRadius: 18,
    alignItems: 'center',
    justifyContent: 'center',
  },
  textoAviso: {
    flex: 1,
    gap: Spacing.half,
  },
  botonesAviso: {
    flexDirection: 'row',
    gap: Spacing.two,
  },
});
