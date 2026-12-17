import * as WebBrowser from 'expo-web-browser';
import type { Dispatch, SetStateAction } from 'react';
import { StyleSheet } from 'react-native';

import { nombrarPunto } from '@/lib/direcciones';
import { nombreDeCoordenada, type Coordenada, type Parada } from '@/lib/paradas';
import type { PropsDelMapa } from './comun';
import MapaDeParadas from './mapa-de-paradas';

async function abrirEnlace(direccion: string) {
  if (direccion.startsWith('https://')) await WebBrowser.openBrowserAsync(direccion);
}

type Props = Omit<PropsDelMapa, 'dom' | 'onAbrirEnlace' | 'onElegirPunto'> & {
  setDestino: Dispatch<SetStateAction<Parada | null>>;
  alMarcar?: () => void;
};

export function Mapa({ setDestino, alMarcar, ...props }: Props) {
  async function elegirPunto(coordenada: Coordenada) {
    alMarcar?.();
    setDestino({ coordenada, nombre: nombreDeCoordenada(coordenada) });
    const nombre = await nombrarPunto(coordenada);
    // Una búsqueda lenta nunca debe reemplazar una selección posterior.
    setDestino((actual) => (actual?.coordenada === coordenada ? { ...actual, nombre } : actual));
  }

  return (
    <MapaDeParadas
      {...props}
      onElegirPunto={elegirPunto}
      onAbrirEnlace={abrirEnlace}
      dom={{ style: StyleSheet.absoluteFill, scrollEnabled: false }}
    />
  );
}
