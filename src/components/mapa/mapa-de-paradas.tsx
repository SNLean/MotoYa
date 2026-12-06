'use dom';

import 'maplibre-gl/dist/maplibre-gl.css';

import { useFonts } from 'expo-font';
import { Map as MapaBase, Marker, type LngLat, type MapTouchEvent } from 'maplibre-gl';
import { useEffect, useRef, useState } from 'react';

import { Colors, ColoresDelMapa, Fuentes } from '@/constants/theme';
import { estiloDelMapa } from '@/lib/estilo-del-mapa';
import { encuadreDeLaRuta } from '@/lib/paradas';
import { crearToqueLargo } from '@/lib/toque-largo';

import { CENTRO_INICIAL, puntosDeLaLinea, ZOOM_EN_TU_UBICACION, type PropsDelMapa } from './comun';

/**
 * Mapa propio de la pestaña Mapa (decisión docs/decisiones/0016): MapLibre con
 * el estilo de `src/lib/estilo-del-mapa.ts` sobre las calles de OpenFreeMap. Es
 * un componente DOM: en la web se muestra tal cual y en el teléfono corre dentro
 * de una vista web, también en Expo Go. Es siempre claro, aunque el teléfono
 * esté en oscuro. Lo que se ve sale del estilo; acá solo se le pasan los datos,
 * se ponen las paradas y se mueve la cámara.
 */

/** Definida solo dentro de la vista web del teléfono; en la web no existe. */
const EN_EL_TELEFONO = Boolean(process.env.EXPO_DOM_HOST_OS);

/** Lo que dura el movimiento de la cámara (docs/identidad-visual.md, Movimiento). */
const DURACION_MS = 250;

/** Aire alrededor de la ruta al encuadrarla. */
const MARGEN = 24;

/** Hasta dónde se acerca al encuadrar una ruta muy corta. */
const ZOOM_MAXIMO_DE_LA_RUTA = 16;

/** Estilo vacío para arrancar: el de verdad llega con los datos, en cuanto el mapa está listo. */
const SIN_ESTILO = { version: 8 as const, sources: {}, layers: [] };

export default function MapaDeParadas({
  ubicacion,
  paradas,
  ruta,
  sinMovimiento,
  margenAbajo,
  onElegirPunto,
}: PropsDelMapa) {
  const contenedor = useRef<HTMLDivElement>(null);
  const [mapa, setMapa] = useState<MapaBase | null>(null);
  const yaCentrado = useRef(false);
  const elegir = useRef(onElegirPunto);

  // El número de las paradas va en Archivo, como en el resto de la app.
  useFonts({ [Fuentes.bold]: require('@/assets/fonts/Archivo-Bold.ttf') });

  useEffect(() => {
    elegir.current = onElegirPunto;
  }, [onElegirPunto]);

  // Se crea una sola vez.
  useEffect(() => {
    if (!contenedor.current) return;
    const nuevo = new MapaBase({
      container: contenedor.current,
      style: SIN_ESTILO,
      center: [CENTRO_INICIAL.longitude, CENTRO_INICIAL.latitude],
      zoom: 11,
      // Los créditos de las calles quedan siempre a la vista, no detrás de un botón.
      attributionControl: { compact: false },
      dragRotate: false,
      pitchWithRotate: false,
      touchPitch: false,
    });
    nuevo.touchZoomRotate.disableRotation();
    nuevo.on('load', () => setMapa(nuevo));
    return () => {
      setMapa(null);
      nuevo.remove();
    };
  }, []);

  // Con cada cambio el estilo se arma entero; MapLibre aplica solo la diferencia.
  useEffect(() => {
    if (!mapa) return;
    const linea = puntosDeLaLinea(ubicacion, paradas, ruta);
    mapa.setStyle(estiloDelMapa({ linea, ubicacion }), { diff: true });
  }, [mapa, ubicacion, paradas, ruta]);

  // Elegir un punto: en el teléfono, mantener apretado; en la web, un clic.
  useEffect(() => {
    if (!mapa) return;
    const avisar = ({ lat, lng }: LngLat) => {
      void elegir.current({ latitude: lat, longitude: lng });
    };

    if (!EN_EL_TELEFONO) {
      const alHacerClic = (e: { lngLat: LngLat }) => avisar(e.lngLat);
      mapa.on('click', alHacerClic);
      return () => {
        mapa.off('click', alHacerClic);
      };
    }

    let comienzo: LngLat | null = null;
    const toque = crearToqueLargo({
      onToqueLargo: () => {
        if (comienzo) avisar(comienzo);
      },
    });
    const empezar = (e: MapTouchEvent) => {
      comienzo = e.lngLat;
      toque.empezar(e.point.x, e.point.y, e.originalEvent.touches.length);
    };
    const mover = (e: MapTouchEvent) =>
      toque.mover(e.point.x, e.point.y, e.originalEvent.touches.length);
    mapa.on('touchstart', empezar);
    mapa.on('touchmove', mover);
    mapa.on('touchend', toque.terminar);
    mapa.on('touchcancel', toque.terminar);
    return () => {
      toque.terminar();
      mapa.off('touchstart', empezar);
      mapa.off('touchmove', mover);
      mapa.off('touchend', toque.terminar);
      mapa.off('touchcancel', toque.terminar);
    };
  }, [mapa]);

  // Las paradas: el círculo numerado de docs/identidad-visual.md.
  useEffect(() => {
    if (!mapa) return;
    const c = Colors.light;
    const marcadores = paradas.map((parada, i) =>
      new Marker({
        element: circuloDeParada(i + 1, i === paradas.length - 1, parada.nombre, c),
      })
        .setLngLat([parada.coordenada.longitude, parada.coordenada.latitude])
        .addTo(mapa),
    );
    return () => marcadores.forEach((m) => m.remove());
  }, [mapa, paradas]);

  // El panel de abajo tapa el mapa: el centro y los encuadres quedan por encima.
  useEffect(() => {
    mapa?.setPadding({ top: 0, right: 0, bottom: margenAbajo, left: 0 });
  }, [mapa, margenAbajo]);

  // La primera vez que se sabe dónde estás, el mapa va ahí.
  useEffect(() => {
    if (!mapa || !ubicacion || yaCentrado.current) return;
    yaCentrado.current = true;
    const destino = {
      center: [ubicacion.longitude, ubicacion.latitude] as [number, number],
      zoom: ZOOM_EN_TU_UBICACION,
    };
    if (sinMovimiento) mapa.jumpTo(destino);
    else mapa.flyTo({ ...destino, duration: DURACION_MS });
  }, [mapa, ubicacion, sinMovimiento]);

  // Cuando llega el camino, se encuadra entero.
  useEffect(() => {
    if (!mapa || !ruta) return;
    const caja = encuadreDeLaRuta(ruta);
    if (!caja) return;
    mapa.fitBounds(caja, {
      padding: MARGEN,
      maxZoom: ZOOM_MAXIMO_DE_LA_RUTA,
      animate: !sinMovimiento,
    });
  }, [mapa, ruta, sinMovimiento]);

  return (
    <div
      ref={contenedor}
      style={{
        position: 'absolute',
        inset: 0,
        backgroundColor: ColoresDelMapa.tierra,
        // Mantener apretado no tiene que seleccionar texto ni abrir el menú del sistema.
        WebkitUserSelect: 'none',
        userSelect: 'none',
        WebkitTouchCallout: 'none',
      }}
    />
  );
}

/** Círculo de 30 px con el número en Archivo Bold 14; el destino, en lima. */
function circuloDeParada(
  numero: number,
  destino: boolean,
  nombre: string,
  c: (typeof Colors)['light'],
): HTMLElement {
  const circulo = document.createElement('div');
  circulo.textContent = String(numero);
  circulo.title = nombre;
  circulo.setAttribute(
    'aria-label',
    destino ? `Destino: ${nombre}` : `Parada ${numero}: ${nombre}`,
  );
  Object.assign(circulo.style, {
    width: '30px',
    height: '30px',
    boxSizing: 'border-box',
    borderRadius: '50%',
    border: `2px solid ${c.text}`,
    backgroundColor: destino ? c.accent : c.primary,
    color: destino ? c.onAccent : c.onPrimary,
    fontFamily: Fuentes.bold,
    fontSize: '14px',
    lineHeight: '1',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
  });
  return circulo;
}
