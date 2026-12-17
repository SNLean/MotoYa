import * as Location from 'expo-location';
import { useFocusEffect } from 'expo-router';
import { useCallback, useRef, useState } from 'react';

import type { Coordenada } from '@/lib/paradas';

/**
 * Tu ubicación mientras la pestaña Mapa está a la vista. Usa solo el permiso
 * «mientras usás la app», deja de seguirte al salir de la pestaña y no se guarda
 * en ningún lado (decisión docs/decisiones/0016).
 */
export function useUbicacion() {
  const [permiso, pedirPermiso] = Location.useForegroundPermissions();
  const ultima = useRef<Location.LocationObject | null>(null);
  const [ubicacion, setUbicacion] = useState<Coordenada | null>(null);
  const [velocidad, setVelocidad] = useState<number | null>(null);
  const [gpsParaNavegar, setGpsParaNavegar] = useState<Coordenada | null>(null);
  const concedido = permiso?.granted ?? false;

  useFocusEffect(
    useCallback(() => {
      if (!concedido) return;
      let activa = true;
      let vencimiento: ReturnType<typeof setTimeout> | undefined;
      const sinLectura = () => {
        if (!activa) return;
        setVelocidad(null);
        setGpsParaNavegar(null);
      };
      let suscripcion: Location.LocationSubscription | null = null;
      Location.watchPositionAsync(
        // Sin distancia mínima para registrar también la detención.
        { accuracy: Location.Accuracy.High, distanceInterval: 0, timeInterval: 1000 },
        (lectura) => {
          if (!activa) return;
          ultima.current = lectura;
          const { coords, timestamp } = lectura;
          setUbicacion({ latitude: coords.latitude, longitude: coords.longitude });
          clearTimeout(vencimiento);
          const restante = 5000 - Math.max(0, Date.now() - timestamp);
          const { speed } = coords;
          if (!(restante > 0)) {
            sinLectura();
            return;
          }
          setGpsParaNavegar(
            coords.accuracy != null && coords.accuracy >= 0 && coords.accuracy <= 40
              ? { latitude: coords.latitude, longitude: coords.longitude }
              : null,
          );
          setVelocidad(
            speed != null && Number.isFinite(speed) && speed >= 0 ? Math.round(speed * 3.6) : null,
          );
          vencimiento = setTimeout(sinLectura, restante);
        },
        sinLectura,
      )
        .then((s) => {
          if (activa) suscripcion = s;
          else s.remove();
        })
        .catch(sinLectura);
      return () => {
        activa = false;
        ultima.current = null;
        setGpsParaNavegar(null);
        clearTimeout(vencimiento);
        setVelocidad(null);
        suscripcion?.remove();
      };
    }, [concedido]),
  );

  function lecturaActual() {
    const dato = ultima.current;
    return concedido && dato && Date.now() - dato.timestamp <= 5000 ? dato : null;
  }
  return {
    permiso,
    pedirPermiso,
    ubicacion: concedido ? ubicacion : null,
    gpsParaNavegar: concedido ? gpsParaNavegar : null,
    velocidad,
    lecturaActual,
  };
}
