import { Image } from 'expo-image';
import { router } from 'expo-router';
import { memo, useCallback, useEffect, useMemo, useState } from 'react';
import { Linking, Modal, ScrollView, StyleSheet, View, useWindowDimensions } from 'react-native';

import { ThemedText } from '@/components/themed-text';
import CapturaRuta from '@/components/mapa/captura-ruta';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { Radius, Spacing, type Palette } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';
import { formatearDistancia, formatearDuracion } from '@/lib/formato';
import { encuadreDeLaRuta, type Coordenada } from '@/lib/paradas';
import type { RutaCompartida } from '@/lib/ruta-compartida';

function miniMapa(puntos: Coordenada[], c: Palette) {
  const limites = encuadreDeLaRuta(puntos);
  if (!limites) return;
  const [[oeste, sur], [este, norte]] = limites;
  const lat = (sur + norte) / 2;
  const lon = (oeste + este) / 2;
  // Compensar la longitud a esta latitud y reservar margen para los dos extremos.
  const factor = Math.cos((lat * Math.PI) / 180);
  const escala = 1 / Math.max(((este - oeste) * factor) / 264, (norte - sur) / 189, 1e-9);
  const trazo = puntos.map(({ latitude, longitude }) => ({
    x: Math.round(150 + (longitude - lon) * factor * escala),
    y: Math.round(112.5 - (latitude - lat) * escala),
  }));
  const inicio = trazo[0];
  const fin = trazo[trazo.length - 1];
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="900" height="675" viewBox="0 0 300 225">
    <polyline points="${trazo.map(({ x, y }) => `${x},${y}`).join(' ')}" fill="none" stroke="${c.primary}" stroke-width="4" stroke-linejoin="round"/>
    <circle cx="${inicio.x}" cy="${inicio.y}" r="6" fill="${c.card}" stroke="${c.primary}" stroke-width="3"/>
    <circle cx="${fin.x}" cy="${fin.y}" r="6" fill="${c.accent}" stroke="${c.onAccent}" stroke-width="3"/>
  </svg>`;
  return `data:image/svg+xml;base64,${btoa(svg)}`;
}

// Serializar capturas evita abrir varias vistas WebGL al cargar una lista de rutas.
const capturas = new WeakMap<Coordenada[], string>();
const cola = new Set<() => void>();
function siguiente() {
  cola.values().next().value?.();
}

const VistaAerea = memo(function VistaAerea({ puntos }: { puntos: Coordenada[] }) {
  const c = useTheme();
  const [imagen, mostrar] = useState(() => capturas.get(puntos));
  const [turno, activar] = useState(false);
  const esquema = useMemo(() => miniMapa(puntos, c), [puntos, c]);
  const terminar = useCallback(
    async (uri: string | null) => {
      if (uri) capturas.set(puntos, uri);
      mostrar(uri ?? '');
    },
    [puntos],
  );

  useEffect(() => {
    if (imagen !== undefined) return;
    const iniciar = () => {
      const previa = capturas.get(puntos);
      if (previa) mostrar(previa);
      else activar(true);
    };
    cola.add(iniciar);
    if (cola.size === 1) iniciar();
    return () => {
      cola.delete(iniciar);
      siguiente();
    };
  }, [imagen, puntos]);
  useEffect(() => {
    if (!turno || imagen !== undefined) return;
    const plazo = setTimeout(() => mostrar(''), 15000);
    return () => clearTimeout(plazo);
  }, [turno, imagen]);

  return (
    <>
      <Image
        accessibilityLabel="Vista aérea del recorrido completo"
        source={{ uri: imagen || esquema }}
        contentFit="contain"
        cachePolicy="none"
        style={[StyleSheet.absoluteFill, { backgroundColor: c.primarySoft }]}
      />
      {turno && imagen === undefined && (
        <View pointerEvents="none" style={styles.captura}>
          <CapturaRuta
            puntos={puntos}
            alTerminar={terminar}
            dom={{ scrollEnabled: false, style: { width: 400, height: 300 } }}
          />
        </View>
      )}
      {!!imagen && <Creditos />}
    </>
  );
});

function Creditos() {
  return (
    <View style={styles.creditos}>
      <ThemedText
        accessibilityRole="link"
        style={styles.fuente}
        onPress={() => Linking.openURL('https://www.openmaptiles.org/')}>
        © OpenMapTiles
      </ThemedText>
      <ThemedText
        accessibilityRole="link"
        style={styles.fuente}
        onPress={() => Linking.openURL('https://www.openstreetmap.org/copyright')}>
        © OpenStreetMap
      </ThemedText>
      <ThemedText
        accessibilityRole="link"
        style={styles.fuente}
        onPress={() => Linking.openURL('https://datos.energia.gob.ar/dataset/precios-en-surtidor')}>
        Energía · CC BY
      </ThemedText>
    </View>
  );
}

type Props = {
  ruta: RutaCompartida;
  publicacionId?: string;
  enMuro?: boolean;
  editor?: React.ReactNode;
};

export function RutaAdjunta({ ruta, publicacionId, enMuro, editor }: Props) {
  const [elegir, mostrar] = useState(false);
  function iniciar(desde: 'gps' | 'inicio') {
    if (!publicacionId) return;
    mostrar(false);
    router.navigate({
      pathname: '/(app)/(tabs)/mapa',
      params: { recorrido: publicacionId, desde },
    });
  }
  const { height } = useWindowDimensions();
  const nombres = ruta.paradas.map((p) => p.nombre);
  const clave = useMemo(() => JSON.stringify(ruta.puntos), [ruta.puntos]);

  return (
    <View style={styles.ruta}>
      <View style={[styles.mapa, enMuro && styles.muro, { maxHeight: height * 0.56 }]}>
        {editor ?? <VistaAerea key={clave} puntos={ruta.puntos} />}
        {editor && <Creditos />}
      </View>
      <ThemedText type="defaultBold">
        {ruta.tipo === 'planificada' ? 'Ruta planificada' : 'Ruta recorrida'}
      </ThemedText>
      <ThemedText type="smallBold" themeColor="textSecondary">
        {formatearDistancia(ruta.distanciaMetros)} · {formatearDuracion(ruta.duracionSegundos)}
      </ThemedText>
      <ThemedText type="small" accessibilityLabel={`Paradas en orden: ${nombres.join(', ')}`}>
        {nombres.join(' → ')}
      </ThemedText>
      {publicacionId && <Button titulo="Iniciar ruta" icono="ruta" onPress={() => mostrar(true)} />}
      {elegir && (
        <Modal transparent animationType="fade" onRequestClose={() => mostrar(false)}>
          <ScrollView
            style={{ backgroundColor: '#0008' }}
            contentContainerStyle={{
              flexGrow: 1,
              justifyContent: 'center',
              padding: Spacing.four,
            }}>
            <Card>
              <ThemedText type="subtitle">¿Desde dónde arrancás?</ThemedText>
              <ThemedText>
                Sumate en el punto más cercano y seguí el camino publicado. Para calcular el acceso,
                enviamos tu ubicación y ese punto al proveedor de rutas en la Unión Europea.
              </ThemedText>
              <Button titulo="Desde mi ubicación" icono="ruta" onPress={() => iniciar('gps')} />
              <ThemedText>Para hacer el recorrido completo, salí desde {nombres[0]}.</ThemedText>
              <Button
                titulo="Desde el inicio de la ruta"
                variante="secundario"
                onPress={() => iniciar('inicio')}
              />
              <Button titulo="Cancelar" variante="texto" onPress={() => mostrar(false)} />
            </Card>
          </ScrollView>
        </Modal>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  ruta: { gap: Spacing.two },
  mapa: { aspectRatio: 4 / 3, borderRadius: Radius.medium, overflow: 'hidden' },
  muro: { marginHorizontal: -Spacing.three, borderRadius: 0 },
  captura: { position: 'absolute', width: 400, height: 300, opacity: 0 },
  creditos: {
    position: 'absolute',
    maxWidth: '100%',
    flexWrap: 'wrap',
    right: 0,
    bottom: 0,
    paddingHorizontal: 4,
    flexDirection: 'row',
    gap: 5,
    backgroundColor: '#ffffffe8',
  },
  fuente: { fontSize: 11, lineHeight: 18, color: '#27372f' },
});
