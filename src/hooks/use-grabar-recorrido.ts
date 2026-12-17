import * as Location from 'expo-location';
import { useFocusEffect } from 'expo-router';
import { useCallback, useRef, useState } from 'react';
import { AppState } from 'react-native';

import type { Coordenada } from '@/lib/paradas';
import { armarRutaCompartida, type RutaCompartida } from '@/lib/ruta-compartida';

type Grabacion = {
  puntos: Coordenada[];
  metros: number;
  inicio: number;
  ultima: number;
  fin?: number;
  gps?: Location.LocationSubscription;
};

function agregar(g: Grabacion, { coords, timestamp }: Location.LocationObject) {
  const { latitude, longitude, accuracy } = coords;
  if (
    !Number.isFinite(latitude) ||
    Math.abs(latitude) > 90 ||
    !Number.isFinite(longitude) ||
    Math.abs(longitude) > 180 ||
    accuracy == null ||
    !(accuracy >= 0 && accuracy <= 30) ||
    !(timestamp > g.ultima && timestamp >= g.inicio && timestamp <= Date.now())
  )
    return;

  const anterior = g.puntos.at(-1);
  if (anterior) {
    const norte = (latitude - anterior.latitude) * 111320;
    const este = (longitude - anterior.longitude) * 111320 * Math.cos((latitude * Math.PI) / 180);
    const tramo = Math.hypot(norte, este);
    // Ignorá la deriva dentro del margen del GPS y saltos de más de 80 m/s.
    if (tramo < Math.max(5, accuracy) || tramo > 80 * ((timestamp - g.ultima) / 1000)) return;
    g.metros += tramo;
  }
  g.puntos.push({ latitude, longitude });
  g.ultima = timestamp;
}

export function useGrabarRecorrido() {
  const actual = useRef<Grabacion | null>(null);
  const [grabando, setGrabando] = useState(false);
  const [metros, setMetros] = useState(0);
  const [error, setError] = useState<string | null>(null);

  const cancelar = useCallback(() => {
    const g = actual.current;
    actual.current = null;
    g?.gps?.remove();
    setGrabando(false);
    setMetros(0);
    setError(null);
  }, []);

  const interrumpir = useCallback(
    (motivo: string) => {
      const g = actual.current;
      if (!g || g.fin != null) return;
      g.fin = Date.now();
      g.gps?.remove();
      g.gps = undefined;
      // Conservá la acción Detener, pero nunca unas dos tramos separados.
      if (g.puntos.length < 2) cancelar();
      setError(motivo);
    },
    [cancelar],
  );

  useFocusEffect(
    useCallback(() => {
      const estado = AppState.addEventListener('change', (valor) => {
        if (valor === 'background') interrumpir('La grabación se interrumpió al salir de la app.');
      });
      return () => {
        estado.remove();
        cancelar();
      };
    }, [cancelar, interrumpir]),
  );

  const iniciar = useCallback(async () => {
    if (actual.current || AppState.currentState === 'background') return;
    const g: Grabacion = { puntos: [], metros: 0, ultima: 0, inicio: Date.now() };
    actual.current = g;
    setError(null);
    const fallo = () => {
      if (actual.current === g) interrumpir('No se pudo obtener tu ubicación.');
    };
    try {
      const permiso = await Location.requestForegroundPermissionsAsync();
      if (actual.current !== g) return;
      if (!permiso.granted) {
        interrumpir('Permití el acceso a tu ubicación para grabar el recorrido.');
        return;
      }
      g.inicio = Date.now();
      setGrabando(true);
      const gps = await Location.watchPositionAsync(
        { accuracy: Location.Accuracy.High, distanceInterval: 5, timeInterval: 1000 },
        (lectura) => {
          if (actual.current !== g || g.fin != null) return;
          agregar(g, lectura);
          setMetros(Math.round(g.metros));
        },
        fallo,
      );
      if (actual.current === g && g.fin == null) g.gps = gps;
      else gps.remove();
    } catch {
      fallo();
    }
  }, [interrumpir]);

  const detener = useCallback((): RutaCompartida | null => {
    const g = actual.current;
    cancelar();
    if (!g || g.puntos.length < 2) return null;
    const segundos = Math.round(((g.fin ?? Date.now()) - g.inicio) / 1000);
    try {
      return armarRutaCompartida('recorrida', g.puntos, [], g.metros, Math.max(1, segundos));
    } catch {
      setError('No se pudo armar el recorrido con las lecturas del GPS.');
      return null;
    }
  }, [cancelar]);

  return { grabando, iniciar, detener, cancelar, error, metros };
}
