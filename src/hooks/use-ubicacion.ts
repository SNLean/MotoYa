import * as Location from 'expo-location';
import { useFocusEffect } from 'expo-router';
import { useCallback, useState } from 'react';

import type { Coordenada } from '@/lib/paradas';

/**
 * Tu ubicación mientras la pestaña Mapa está a la vista. Usa solo el permiso
 * «mientras usás la app», deja de seguirte al salir de la pestaña y no se guarda
 * en ningún lado (decisión docs/decisiones/0015).
 */
export function useUbicacion() {
  const [permiso, pedirPermiso] = Location.useForegroundPermissions();
  const [ubicacion, setUbicacion] = useState<Coordenada | null>(null);
  const concedido = permiso?.granted ?? false;

  useFocusEffect(
    useCallback(() => {
      if (!concedido) return;
      let activa = true;
      let suscripcion: Location.LocationSubscription | null = null;
      Location.watchPositionAsync(
        // Precisión media y cada 25 m: alcanza para el mapa y gasta menos batería.
        { accuracy: Location.Accuracy.Balanced, distanceInterval: 25 },
        ({ coords }) => setUbicacion({ latitude: coords.latitude, longitude: coords.longitude }),
      )
        .then((s) => {
          if (activa) suscripcion = s;
          else s.remove();
        })
        .catch(() => {});
      return () => {
        activa = false;
        suscripcion?.remove();
      };
    }, [concedido]),
  );

  return { permiso, pedirPermiso, ubicacion: concedido ? ubicacion : null };
}
