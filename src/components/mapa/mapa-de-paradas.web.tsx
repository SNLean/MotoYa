import {
  AdvancedMarker,
  APIProvider,
  ColorScheme,
  Map,
  Polyline,
  useMap,
} from '@vis.gl/react-google-maps';
import { useEffect, useRef } from 'react';
import { StyleSheet, View } from 'react-native';

import { EmptyState } from '@/components/ui/empty-state';
import { Spacing } from '@/constants/theme';
import { useColorScheme } from '@/hooks/use-color-scheme';
import { useTheme } from '@/hooks/use-theme';
import type { Coordenada } from '@/lib/paradas';

import { CENTRO_INICIAL, puntosDeLaLinea, type PropsDelMapa } from './comun';
import { NumeroDeParada } from './numero-de-parada';

/** Clave de navegador de Maps JavaScript API, limitada a los dominios de MotoYa. */
const CLAVE = process.env.EXPO_PUBLIC_GOOGLE_MAPS_WEB_API_KEY;
/** Los marcadores nuevos de Google piden un Map ID. `DEMO_MAP_ID` sirve solo para probar. */
const MAP_ID = process.env.EXPO_PUBLIC_GOOGLE_MAPS_WEB_MAP_ID || 'DEMO_MAP_ID';

const aGoogle = ({ latitude, longitude }: Coordenada) => ({ lat: latitude, lng: longitude });

/**
 * Mapa de la web: Google Maps JavaScript. react-native-maps no anda en el
 * navegador (decisión docs/decisiones/0015). Se elige un punto con un clic.
 */
export function MapaDeParadas(props: PropsDelMapa) {
  const esquema = useColorScheme();
  if (!CLAVE) {
    return (
      <View style={styles.sinClave}>
        <EmptyState
          icono="mapa"
          titulo="Falta el mapa de la web"
          descripcion="El mapa de Google necesita su clave para la web. Mientras tanto, usá la app del teléfono."
        />
      </View>
    );
  }
  return (
    <APIProvider apiKey={CLAVE} language="es-419" region="AR">
      {/* El esquema de colores no cambia después de crear el mapa: con otro, se crea de nuevo. */}
      <Map
        key={esquema ?? 'light'}
        mapId={MAP_ID}
        colorScheme={esquema === 'dark' ? ColorScheme.DARK : ColorScheme.LIGHT}
        defaultCenter={aGoogle(CENTRO_INICIAL)}
        defaultZoom={12}
        gestureHandling="greedy"
        disableDefaultUI
        zoomControl
        clickableIcons={false}
        style={MAPA_A_PANTALLA_COMPLETA}
        onClick={(e) => {
          const punto = e.detail.latLng;
          if (punto) props.onElegirPunto({ latitude: punto.lat, longitude: punto.lng });
        }}>
        <Contenido {...props} />
      </Map>
    </APIProvider>
  );
}

function Contenido({ ubicacion, paradas, ruta, margenAbajo }: PropsDelMapa) {
  const c = useTheme();
  const mapa = useMap();
  const yaCentrado = useRef(false);

  // La primera vez que se sabe dónde estás, el mapa va ahí.
  useEffect(() => {
    if (!mapa || !ubicacion || yaCentrado.current) return;
    yaCentrado.current = true;
    mapa.panTo(aGoogle(ubicacion));
    mapa.setZoom(14);
  }, [mapa, ubicacion]);

  // Cuando llega el camino, se encuadra entero por encima del panel.
  useEffect(() => {
    if (!mapa || !ruta?.length) return;
    const latitudes = ruta.map((p) => p.latitude);
    const longitudes = ruta.map((p) => p.longitude);
    mapa.fitBounds(
      {
        north: Math.max(...latitudes),
        south: Math.min(...latitudes),
        east: Math.max(...longitudes),
        west: Math.min(...longitudes),
      },
      {
        top: Spacing.five,
        right: Spacing.five,
        bottom: margenAbajo + Spacing.five,
        left: Spacing.five,
      },
    );
  }, [mapa, ruta, margenAbajo]);

  const linea = puntosDeLaLinea(ubicacion, paradas, ruta);

  return (
    <>
      {linea.puntos.length > 1 ? (
        <Polyline
          path={linea.puntos.map(aGoogle)}
          strokeColor={c.primary}
          strokeWeight={4}
          // Google dibuja la línea punteada con un trazo que se repite sobre una línea invisible.
          strokeOpacity={linea.recta ? 0 : 1}
          icons={
            linea.recta
              ? [
                  {
                    icon: { path: 'M 0,-1 0,1', strokeOpacity: 1, strokeWeight: 4, scale: 2 },
                    offset: '0',
                    repeat: '14px',
                  },
                ]
              : undefined
          }
        />
      ) : null}
      {ubicacion ? (
        <AdvancedMarker position={aGoogle(ubicacion)} title="Estás acá" {...CENTRADO}>
          <View style={[styles.yo, { backgroundColor: c.primary, borderColor: c.card }]} />
        </AdvancedMarker>
      ) : null}
      {paradas.map((parada, i) => (
        <AdvancedMarker
          key={parada.id}
          position={aGoogle(parada.coordenada)}
          title={parada.nombre}
          {...CENTRADO}>
          <NumeroDeParada numero={i + 1} destino={i === paradas.length - 1} />
        </AdvancedMarker>
      ))}
    </>
  );
}

/** Los círculos se clavan por el medio, no por abajo como el alfiler de serie. */
const CENTRADO = { anchorLeft: '-50%', anchorTop: '-50%' };

const MAPA_A_PANTALLA_COMPLETA = { position: 'absolute', inset: 0 } as const;

const styles = StyleSheet.create({
  sinClave: {
    flex: 1,
    justifyContent: 'center',
  },
  yo: {
    width: 18,
    height: 18,
    borderRadius: 9,
    borderWidth: 3,
  },
});
