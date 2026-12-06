import { isRunningInExpoGo } from 'expo';
import Constants from 'expo-constants';
import { useEffect, useRef } from 'react';
import { Platform, StyleSheet } from 'react-native';
import MapView, { Marker, Polyline, PROVIDER_DEFAULT, PROVIDER_GOOGLE } from 'react-native-maps';
import { useReducedMotion } from 'react-native-reanimated';

import { Spacing } from '@/constants/theme';
import { useColorScheme } from '@/hooks/use-color-scheme';
import { useTheme } from '@/hooks/use-theme';

import { ACERCAMIENTO, CENTRO_INICIAL, puntosDeLaLinea, type PropsDelMapa } from './comun';
import { NumeroDeParada } from './numero-de-parada';

/**
 * Google Maps en Android y en el iPhone. Expo Go para iPhone no trae el SDK de
 * Google, así que ahí se ve el mapa de Apple. La app de prueba propia lo trae
 * solo si se armó con la clave de iOS, y eso lo avisa `app.config.ts`
 * (decisión docs/decisiones/0015).
 */
const CON_GOOGLE_EN_IOS = Constants.expoConfig?.extra?.mapaDeGoogleEnIos === true;
const PROVEEDOR =
  Platform.OS === 'ios' && (isRunningInExpoGo() || !CON_GOOGLE_EN_IOS)
    ? PROVIDER_DEFAULT
    : PROVIDER_GOOGLE;

/** Lo que dura el movimiento de la cámara (docs/identidad-visual.md, Movimiento). */
const DURACION_MS = 250;

/** Mapa del teléfono (react-native-maps). La web usa `mapa-de-paradas.web.tsx`. */
export function MapaDeParadas({
  ubicacion,
  paradas,
  ruta,
  onElegirPunto,
  margenAbajo,
}: PropsDelMapa) {
  const c = useTheme();
  const esquema = useColorScheme();
  const sinMovimiento = useReducedMotion();
  const mapa = useRef<MapView>(null);
  const yaCentrado = useRef(false);

  // La primera vez que se sabe dónde estás, el mapa va ahí.
  useEffect(() => {
    if (!ubicacion || yaCentrado.current) return;
    yaCentrado.current = true;
    mapa.current?.animateToRegion(
      { ...ubicacion, latitudeDelta: ACERCAMIENTO, longitudeDelta: ACERCAMIENTO },
      sinMovimiento ? 0 : DURACION_MS,
    );
  }, [ubicacion, sinMovimiento]);

  // Cuando llega el camino, se encuadra entero por encima del panel.
  useEffect(() => {
    if (!ruta) return;
    mapa.current?.fitToCoordinates(ruta, {
      edgePadding: {
        top: Spacing.five,
        right: Spacing.five,
        bottom: margenAbajo + Spacing.five,
        left: Spacing.five,
      },
      animated: !sinMovimiento,
    });
  }, [ruta, margenAbajo, sinMovimiento]);

  const linea = puntosDeLaLinea(ubicacion, paradas, ruta);

  return (
    <MapView
      ref={mapa}
      provider={PROVEEDOR}
      style={StyleSheet.absoluteFill}
      initialRegion={{ ...CENTRO_INICIAL, latitudeDelta: 0.2, longitudeDelta: 0.2 }}
      showsUserLocation={ubicacion !== null}
      showsMyLocationButton={false}
      toolbarEnabled={false}
      userInterfaceStyle={esquema === 'dark' ? 'dark' : 'light'}
      mapPadding={{ top: 0, right: 0, bottom: margenAbajo, left: 0 }}
      onLongPress={(e) => onElegirPunto(e.nativeEvent.coordinate)}>
      {linea.puntos.length > 1 ? (
        <Polyline
          coordinates={linea.puntos}
          strokeColor={c.primary}
          strokeWidth={4}
          lineDashPattern={linea.recta ? [8, 8] : undefined}
        />
      ) : null}
      {paradas.map((parada, i) => (
        <Marker
          key={parada.id}
          coordinate={parada.coordenada}
          title={parada.nombre}
          anchor={{ x: 0.5, y: 0.5 }}>
          <NumeroDeParada numero={i + 1} destino={i === paradas.length - 1} />
        </Marker>
      ))}
    </MapView>
  );
}
