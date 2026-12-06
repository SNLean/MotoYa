'use dom';

import 'maplibre-gl/dist/maplibre-gl.css';

import { useFonts } from 'expo-font';
import {
  Map as MapaBase,
  Marker,
  type LngLat,
  type MapMouseEvent,
  type MapTouchEvent,
} from 'maplibre-gl';
import { useEffect, useRef, useState } from 'react';

import { Colors, ColoresDelMapa, Fuentes } from '@/constants/theme';
import { crearClicSimple } from '@/lib/clic-simple';
import { CREDITOS, estiloDelMapa } from '@/lib/estilo-del-mapa';
import { crearToqueLargo } from '@/lib/toque-largo';

import {
  CENTRO_INICIAL,
  encuadrar,
  enElTelefono,
  mismoContenido,
  puntosDeLaLinea,
  ZOOM_EN_TU_UBICACION,
  type PropsDelMapa,
} from './comun';

/**
 * Mapa propio de la pestaña Mapa (decisión docs/decisiones/0016): MapLibre con
 * el estilo de `src/lib/estilo-del-mapa.ts` sobre las calles de OpenFreeMap. Es
 * un componente DOM: en la web se muestra tal cual y en el teléfono corre dentro
 * de una vista web, también en Expo Go. Es siempre claro, aunque el teléfono
 * esté en oscuro. Lo que se ve sale del estilo; acá solo se le pasan los datos,
 * se ponen las paradas y se mueve la cámara.
 */

/** Lo que dura el movimiento de la cámara (docs/identidad-visual.md, Movimiento). */
const DURACION_MS = 250;

/** El crédito que MapLibre pone solo; se repite porque al pasarle los nuestros deja de ponerlo. */
const CREDITO_DE_MAPLIBRE = '<a href="https://maplibre.org/" target="_blank">MapLibre</a>';

/** Estilo vacío para arrancar: el de verdad llega con los datos, en cuanto el mapa está listo. */
const SIN_ESTILO = { version: 8 as const, sources: {}, layers: [] };

export default function MapaDeParadas({
  ubicacion: ubicacionQueLlega,
  paradas: paradasQueLlegan,
  ruta: rutaQueLlega,
  sinMovimiento,
  margenAbajo,
  onElegirPunto,
  onAbrirEnlace,
}: PropsDelMapa) {
  // En el teléfono llegan listas nuevas en cada render de la pantalla, aunque
  // nada haya cambiado: sin esto, la cámara volvía a encuadrar la ruta cada vez
  // que te movías y las paradas se rehacían.
  const ubicacion = useMismoContenido(ubicacionQueLlega);
  const paradas = useMismoContenido(paradasQueLlegan);
  const ruta = useMismoContenido(rutaQueLlega);
  const contenedor = useRef<HTMLDivElement>(null);
  const [mapa, setMapa] = useState<MapaBase | null>(null);
  const yaCentrado = useRef(false);
  const elegir = useRef(onElegirPunto);
  const abrir = useRef(onAbrirEnlace);

  // El número de las paradas va en Archivo, como en el resto de la app.
  useFonts({ [Fuentes.bold]: require('@/assets/fonts/Archivo-Bold.ttf') });

  useEffect(() => {
    elegir.current = onElegirPunto;
    abrir.current = onAbrirEnlace;
  }, [onElegirPunto, onAbrirEnlace]);

  // Se crea una sola vez.
  useEffect(() => {
    if (!contenedor.current) return;
    const nuevo = new MapaBase({
      container: contenedor.current,
      style: SIN_ESTILO,
      center: [CENTRO_INICIAL.longitude, CENTRO_INICIAL.latitude],
      zoom: 11,
      // Los créditos de las calles quedan siempre a la vista, no detrás de un
      // botón, y fijos: sin conexión también se ven (src/lib/estilo-del-mapa.ts).
      attributionControl: { compact: false, customAttribution: [CREDITO_DE_MAPLIBRE, CREDITOS] },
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

  // Elegir un punto: en el teléfono, mantener apretado; en la web, un clic (el
  // doble clic acerca el mapa y no suma nada). Se pregunta acá si es el
  // teléfono: al cargar el archivo, Expo todavía no lo dijo.
  useEffect(() => {
    if (!mapa) return;
    const avisar = ({ lat, lng }: LngLat) => {
      void elegir.current({ latitude: lat, longitude: lng });
    };

    if (!enElTelefono()) {
      const clic = crearClicSimple({ onClicSimple: avisar });
      const alHacerClic = (e: MapMouseEvent) => clic.clic(e.lngLat, e.originalEvent.detail);
      mapa.on('click', alHacerClic);
      return () => {
        clic.cancelar();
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

  // En el teléfono, los enlaces de los créditos los abre la app: la vista web
  // no los abre (iPhone) o los carga encima del mapa (Android).
  useEffect(() => {
    if (!mapa || !enElTelefono()) return;
    const contenedorDelMapa = mapa.getContainer();
    const alTocar = (e: MouseEvent) => {
      const enlace = e.target instanceof Element ? e.target.closest('a') : null;
      if (!enlace) return;
      e.preventDefault();
      void abrir.current(enlace.href);
    };
    contenedorDelMapa.addEventListener('click', alTocar);
    return () => contenedorDelMapa.removeEventListener('click', alTocar);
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

  // La tarjeta de abajo tapa el mapa: el centro y el encuadre de la ruta quedan
  // por encima, y la ruta se vuelve a encuadrar cuando la tarjeta cambia de alto.
  useEffect(() => {
    if (!mapa) return;
    encuadrar(mapa, ruta, margenAbajo, !sinMovimiento);
  }, [mapa, ruta, margenAbajo, sinMovimiento]);

  // Los créditos van justo encima de la tarjeta, donde no los tapa nada.
  useEffect(() => {
    const creditos = mapa
      ?.getContainer()
      .querySelector<HTMLElement>('.maplibregl-ctrl-bottom-right');
    if (creditos) creditos.style.bottom = `${margenAbajo}px`;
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

/**
 * Devuelve el mismo valor mientras su contenido no cambie, para que los efectos
 * que dependen de él no se repitan con una lista nueva igual a la anterior.
 */
function useMismoContenido<T>(valor: T): T {
  const [guardado, setGuardado] = useState(valor);
  if (mismoContenido(guardado, valor)) return guardado;
  setGuardado(valor);
  return valor;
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
