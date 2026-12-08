import type { LocationPermissionResponse } from 'expo-location';
import { Tabs } from 'expo-router/js-tabs';
import * as WebBrowser from 'expo-web-browser';
import { useEffect, useEffectEvent, useState } from 'react';
import { Linking, LogBox, Platform, StyleSheet, View } from 'react-native';
import Animated, { useReducedMotion } from 'react-native-reanimated';

import { BuscadorDeDirecciones, CampoAdondeVas } from '@/components/mapa/buscador-de-direcciones';
import { CargandoElMapa } from '@/components/mapa/cargando-el-mapa';
import { HojaDelMapa } from '@/components/mapa/hoja-del-mapa';
import MapaDeParadas from '@/components/mapa/mapa-de-paradas';
import { PanelDeDestino } from '@/components/mapa/panel-de-destino';
import { ThemedText } from '@/components/themed-text';
import { Button } from '@/components/ui/button';
import { Icon } from '@/components/ui/icon';
import { APARECE, DESAPARECE } from '@/constants/movimiento';
import { Radius, Spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';
import { useUbicacion } from '@/hooks/use-ubicacion';
import { nombrarPunto } from '@/lib/direcciones';
import {
  nombreDeCoordenada,
  tramosDeLaRuta,
  type Coordenada,
  type Parada,
  type Tramos,
} from '@/lib/paradas';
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
 * «¿Adónde vas?» abre el buscador en toda la pantalla. Todo vive en memoria
 * mientras la app está abierta: nada se guarda en el teléfono ni en Supabase
 * (decisión docs/decisiones/0016).
 */
export default function MapaScreen() {
  const { permiso, pedirPermiso, ubicacion } = useUbicacion();
  const sinMovimiento = useReducedMotion();
  const [destino, setDestino] = useState<Parada | null>(null);
  const [yendo, setYendo] = useState(false);
  const [ruta, setRuta] = useState<Ruta | null>(null);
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
    turnos.nuevo();
    setRuta(null);
    setError(null);
    setReintentable(false);
  };

  const elegirDestino = (nombre: string, coordenada: Coordenada) => {
    olvidarRuta();
    setDestino({ nombre, coordenada });
    setYendo(false);
    setHojaAbierta(true);
  };

  // El punto aparece enseguida con sus coordenadas y después toma el nombre de la calle.
  const elegirPunto = async (coordenada: Coordenada) => {
    elegirDestino(nombreDeCoordenada(coordenada), coordenada);
    const nombre = await nombrarPunto(coordenada);
    setDestino((actual) => (actual?.coordenada === coordenada ? { ...actual, nombre } : actual));
  };

  const encontrada = (nombre: string, coordenada: Coordenada) => {
    setBuscando(false);
    elegirDestino(nombre, coordenada);
  };

  const cerrar = () => {
    olvidarRuta();
    setDestino(null);
    setYendo(false);
  };

  const irHacia = () => {
    setYendo(true);
    // Sin tu ubicación no hay desde dónde salir: vuelve el aviso para darla.
    if (!ubicacion) setAvisoCerrado(false);
  };

  const tramos = yendo && destino ? tramosDeLaRuta(ubicacion, [destino]) : null;
  // Con origen y destino, mientras no hay ruta ni error, el pedido está en camino.
  const cargando = hayRutaPorLasCalles && tramos !== null && ruta === null && error === null;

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
    if (!tramos) return;
    setError(null);
    setReintentable(false);
    trazar(tramos);
  };

  // La ruta se pide al tocar «Ir hacia», o cuando después llega tu ubicación.
  // Que te muevas no la vuelve a pedir.
  const trazarSola = useEffectEvent(() => {
    if (hayRutaPorLasCalles && tramos) trazar(tramos);
  });
  const hayUbicacion = ubicacion !== null;
  useEffect(() => {
    if (yendo) trazarSola();
  }, [yendo, hayUbicacion]);

  const mostrarAviso = permiso !== null && !permiso.granted && !avisoCerrado;

  return (
    <View style={styles.pantalla}>
      {/* Con el buscador abierto, el campo va arriba de todo, sin el título. */}
      <Tabs.Screen options={{ headerShown: !buscando }} />
      <MapaDeParadas
        ubicacion={ubicacion}
        destino={destino}
        yendo={yendo}
        ruta={ruta?.puntos ?? null}
        sinMovimiento={sinMovimiento}
        onElegirPunto={elegirPunto}
        onAbrirEnlace={abrirEnlace}
        onListo={async () => setMapaListo(true)}
        margenAbajo={altoDeLaHoja}
        dom={{ style: StyleSheet.absoluteFill, scrollEnabled: false }}
      />
      {/* Hasta que se ven las calles. La hoja queda encima: se puede buscar igual. */}
      {mapaListo ? null : <CargandoElMapa margenAbajo={altoDeLaHoja} />}
      {mostrarAviso ? (
        <View style={styles.arriba} pointerEvents="box-none">
          <AvisoDeUbicacion
            permiso={permiso}
            onPedir={pedirPermiso}
            onCerrar={() => setAvisoCerrado(true)}
          />
        </View>
      ) : null}
      <HojaDelMapa abierta={hojaAbierta} onCambiar={setHojaAbierta} onAltoVisible={setAltoDeLaHoja}>
        {destino ? (
          <PanelDeDestino
            destino={destino}
            yendo={yendo}
            ruta={ruta}
            cargando={cargando}
            error={error}
            sinUbicacion={!hayUbicacion}
            porLasCalles={hayRutaPorLasCalles}
            onIrHacia={irHacia}
            onReintentar={reintentable ? reintentar : undefined}
            onCerrar={cerrar}
          />
        ) : (
          <CampoAdondeVas onAbrir={() => setBuscando(true)} />
        )}
      </HojaDelMapa>
      {buscando ? (
        <BuscadorDeDirecciones onEncontrada={encontrada} onCerrar={() => setBuscando(false)} />
      ) : null}
    </View>
  );
}

/**
 * Los créditos del mapa, tocados en el teléfono: se abren en el navegador del
 * sistema. Solo páginas `https`, que es lo único que tienen los créditos.
 */
async function abrirEnlace(direccion: string) {
  if (direccion.startsWith('https://')) await WebBrowser.openBrowserAsync(direccion);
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
    ? 'Solo con la app abierta, para mostrarte en el mapa y arrancar la ruta desde donde estás. No la guardamos.'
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
