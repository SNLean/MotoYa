'use dom';

import 'maplibre-gl/dist/maplibre-gl.css';

import {
  Map as MapaBase,
  Marker,
  type LngLat,
  type MapMouseEvent,
  type MapTouchEvent,
} from 'maplibre-gl';
import { useEffect, useRef, useState } from 'react';

import { Colors, ColoresDelMapa } from '@/constants/theme';
import { crearClicSimple } from '@/lib/clic-simple';
import { CREDITOS, estiloDelMapa } from '@/lib/estilo-del-mapa';
import { crearToqueLargo } from '@/lib/toque-largo';

import {
  CENTRO_INICIAL,
  CREDITOS_A_LA_VISTA_MS,
  encuadrar,
  enElTelefono,
  mismoContenido,
  plegarCreditos,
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
 * se marca el destino y se mueve la cámara.
 */

/** Lo que dura el movimiento de la cámara (docs/identidad-visual.md, Movimiento). */
const DURACION_MS = 250;

/** Estilo vacío para arrancar: el de verdad llega con los datos, en cuanto el mapa está listo. */
const SIN_ESTILO = { version: 8 as const, sources: {}, layers: [] };

export default function MapaDeParadas({
  ubicacion: ubicacionQueLlega,
  destino: destinoQueLlega,
  yendo,
  ruta: rutaQueLlega,
  sinMovimiento,
  margenAbajo,
  onElegirPunto,
  onAbrirEnlace,
  onListo,
}: PropsDelMapa) {
  // En el teléfono llegan listas nuevas en cada render de la pantalla, aunque
  // nada haya cambiado: sin esto, la cámara volvía a encuadrar la ruta cada vez
  // que te movías y el destino se rehacía.
  const ubicacion = useMismoContenido(ubicacionQueLlega);
  const destino = useMismoContenido(destinoQueLlega);
  const ruta = useMismoContenido(rutaQueLlega);
  const contenedor = useRef<HTMLDivElement>(null);
  const [mapa, setMapa] = useState<MapaBase | null>(null);
  const yaCentrado = useRef(false);
  const elegir = useRef(onElegirPunto);
  const abrir = useRef(onAbrirEnlace);
  const avisarListo = useRef(onListo);

  useEffect(() => {
    elegir.current = onElegirPunto;
    abrir.current = onAbrirEnlace;
    avisarListo.current = onListo;
  }, [onElegirPunto, onAbrirEnlace, onListo]);

  // Se crea una sola vez.
  useEffect(() => {
    if (!contenedor.current) return;
    const nuevo = new MapaBase({
      container: contenedor.current,
      style: SIN_ESTILO,
      center: [CENTRO_INICIAL.longitude, CENTRO_INICIAL.latitude],
      zoom: 11,
      // Los créditos de las calles se ven al abrir el mapa y se pliegan en un
      // botón ⓘ que los vuelve a mostrar: en cuanto lo movés o, si no, a los
      // tres segundos de que se vean las calles (decisión 0018 y
      // docs/roadmap/creditos-del-mapa.md). Van fijos: sin conexión también se
      // ven (src/lib/estilo-del-mapa.ts).
      attributionControl: { compact: true, customAttribution: CREDITOS },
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
    const linea = puntosDeLaLinea(ubicacion, destino, yendo, ruta);
    mapa.setStyle(estiloDelMapa({ linea, ubicacion }), { diff: true });
  }, [mapa, ubicacion, destino, yendo, ruta]);

  // La primera vez que el mapa queda quieto con las calles dibujadas, la
  // pantalla saca «Cargando el mapa…». Va después del estilo: así espera sus
  // calles, no el estilo vacío del arranque. Si no las puede bajar (sin
  // conexión), avisa igual, para no quedar cargando para siempre. Recién ahí
  // corren los tres segundos de los créditos: antes estaban tapados.
  useEffect(() => {
    if (!mapa) return;
    let plegar: ReturnType<typeof setTimeout> | undefined;
    const alEstarListo = () => {
      mapa.off('idle', alEstarListo);
      mapa.off('error', alEstarListo);
      void avisarListo.current();
      plegar = setTimeout(() => plegarCreditos(mapa.getContainer()), CREDITOS_A_LA_VISTA_MS);
    };
    mapa.on('idle', alEstarListo);
    mapa.on('error', alEstarListo);
    return () => {
      mapa.off('idle', alEstarListo);
      mapa.off('error', alEstarListo);
      clearTimeout(plegar);
    };
  }, [mapa]);

  // Elegir un punto: en el teléfono, mantener apretado; en la web, un clic (el
  // doble clic solo acerca el mapa). Se pregunta acá si es el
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

  // El destino: el círculo lima de docs/identidad-visual.md. Si quedó fuera de
  // la vista (por ejemplo, una dirección buscada), el mapa va hasta él.
  useEffect(() => {
    if (!mapa || !destino) return;
    const { latitude, longitude } = destino.coordenada;
    const marcador = new Marker({ element: circuloDeDestino(destino.nombre, Colors.light) })
      .setLngLat([longitude, latitude])
      .addTo(mapa);
    if (!mapa.getBounds().contains([longitude, latitude])) {
      const centro = { center: [longitude, latitude] as [number, number] };
      if (sinMovimiento) mapa.jumpTo(centro);
      else mapa.easeTo({ ...centro, duration: DURACION_MS });
    }
    return () => {
      marcador.remove();
    };
  }, [mapa, destino, sinMovimiento]);

  // La hoja de abajo tapa el mapa: el centro y el encuadre de la ruta quedan
  // por encima, y la ruta se vuelve a encuadrar cuando la hoja cambia de alto.
  useEffect(() => {
    if (!mapa) return;
    encuadrar(mapa, ruta, margenAbajo, !sinMovimiento);
  }, [mapa, ruta, margenAbajo, sinMovimiento]);

  // Los créditos van justo encima de la hoja, donde no los tapa nada.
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
        // En la web, los controles de MapLibre (los créditos) quedan dentro del
        // mapa: lo que va encima, como «Cargando el mapa…» o el buscador, los tapa.
        isolation: 'isolate',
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

/** Círculo lima de 30 px, con borde y un punto en el centro: el destino. */
function circuloDeDestino(nombre: string, c: (typeof Colors)['light']): HTMLElement {
  const circulo = document.createElement('div');
  circulo.title = nombre;
  circulo.setAttribute('role', 'img');
  circulo.setAttribute('aria-label', `Destino: ${nombre}`);
  Object.assign(circulo.style, {
    width: '30px',
    height: '30px',
    boxSizing: 'border-box',
    borderRadius: '50%',
    border: `2px solid ${c.text}`,
    backgroundColor: c.accent,
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
  });
  const punto = document.createElement('div');
  Object.assign(punto.style, {
    width: '8px',
    height: '8px',
    borderRadius: '50%',
    backgroundColor: c.text,
  });
  circulo.appendChild(punto);
  return circulo;
}
