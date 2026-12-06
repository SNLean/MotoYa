/**
 * Direcciones de la pestaña Mapa con el buscador del propio teléfono
 * (`expo-location`): gratis y sin clave, a diferencia de Google Places. En el
 * iPhone responde Apple y en Android, Google. No anda en la web.
 */
import * as Location from 'expo-location';
import { Platform } from 'react-native';

import { nombreDeCoordenada, type Coordenada } from '@/lib/paradas';

type Direccion = Pick<
  Location.LocationGeocodedAddress,
  'name' | 'street' | 'streetNumber' | 'city' | 'district'
>;

/** "Av. Colón 1234, Córdoba". `null` si no tiene ni calle ni lugar. */
export function nombreDeDireccion(direccion: Direccion): string | null {
  const calle = direccion.street
    ? [direccion.street, direccion.streetNumber].filter(Boolean).join(' ')
    : direccion.name;
  const lugar = direccion.city ?? direccion.district;
  return [calle, lugar].filter(Boolean).join(', ') || null;
}

/** El buscador del teléfono busca en todo el mundo: si no dice el país, se lo suma. */
export function textoParaBuscar(texto: string): string {
  const limpio = texto.trim();
  return /argentina/i.test(limpio) ? limpio : `${limpio}, Argentina`;
}

/** Coordenadas de una dirección escrita. `null` si el teléfono no la encuentra. */
export async function buscarDireccion(texto: string): Promise<Coordenada | null> {
  const [encontrada] = await Location.geocodeAsync(textoParaBuscar(texto));
  return encontrada ? { latitude: encontrada.latitude, longitude: encontrada.longitude } : null;
}

/** Nombre de un punto tocado en el mapa: su dirección si el teléfono la sabe; si no, las coordenadas. */
export async function nombrarPunto(coordenada: Coordenada): Promise<string> {
  if (Platform.OS === 'web') return nombreDeCoordenada(coordenada);
  try {
    const [direccion] = await Location.reverseGeocodeAsync(coordenada);
    return (direccion && nombreDeDireccion(direccion)) || nombreDeCoordenada(coordenada);
  } catch {
    return nombreDeCoordenada(coordenada);
  }
}
