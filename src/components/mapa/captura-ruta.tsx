'use dom';

import 'maplibre-gl/dist/maplibre-gl.css';
import { Map as Mapa, type GeoJSONSource } from 'maplibre-gl';
import { useEffect, useRef, useState } from 'react';

import { estiloDelMapa } from '@/lib/estilo-del-mapa';
import type { Coordenada } from '@/lib/paradas';
import { tomarTramo } from '@/lib/ruta-compartida';
import { encuadrar } from './comun';
import { registrarSurtidor } from './surtidor';

type Props = {
  puntos: Coordenada[];
  alTerminar?: (imagen: string | null) => Promise<void>;
  guias?: Coordenada[];
  alMover?: (desde: Coordenada, hasta: Coordenada, indice: number) => Promise<void>;
  alFallar?: () => Promise<void>;
  dom?: import('expo/dom').DOMProps;
};

// Solo el editor es interactivo. El Muro libera el mapa después de capturarlo.
export default function CapturaRuta(props: Props) {
  const contenedor = useRef<HTMLDivElement>(null);
  const [inicial] = useState(props);
  const { puntos, alTerminar, alMover, alFallar } = inicial;
  const actual = useRef(props);
  const editor = useRef<Mapa | null>(null);
  useEffect(() => {
    actual.current = props;
    if (editor.current) dibujar(editor.current, props.puntos, props.guias);
  }, [props]);
  useEffect(() => {
    if (!contenedor.current) return;
    const estilo = estiloDelMapa({ linea: { puntos, recta: false }, ubicacion: null });
    for (const [id, punto, color] of [
      ['origen', puntos[0], '#14774c'],
      ['destino', puntos[puntos.length - 1], '#b93533'],
    ] as const) {
      estilo.sources[id] = {
        type: 'geojson',
        data: { type: 'Point', coordinates: [punto.longitude, punto.latitude] },
      };
      estilo.layers.push({
        id,
        source: id,
        type: 'circle',
        paint: {
          'circle-radius': id === 'origen' ? 9 : 6,
          'circle-color': color,
          'circle-stroke-width': 2,
          'circle-stroke-color': '#fff',
        },
      });
    }
    let mapa: Mapa | undefined;
    try {
      const vista = new Mapa({
        container: contenedor.current,
        style: estilo,
        interactive: !!alMover,
        dragRotate: false,
        touchPitch: false,
        attributionControl: false,
        ...(!alMover && { pixelRatio: 2 }),
        fadeDuration: 0,
        canvasContextAttributes: { preserveDrawingBuffer: !!alTerminar },
      });
      mapa = vista;
      registrarSurtidor(vista);
      encuadrar(vista, puntos, 0, false, 0, true);
      if (alMover) {
        editor.current = vista;
        vista.touchZoomRotate.disableRotation();
        vista.on('load', () => {
          vista.addSource('guias', {
            type: 'geojson',
            data: { type: 'MultiPoint', coordinates: [] },
          });
          vista.addLayer({
            id: 'guias',
            type: 'circle',
            source: 'guias',
            paint: {
              'circle-radius': 6,
              'circle-color': '#fff',
              'circle-stroke-color': '#126546',
              'circle-stroke-width': 2,
            },
          });
          dibujar(vista, actual.current.puntos, actual.current.guias);
          editarLinea(vista, () => actual.current);
        });
      }
      if (alTerminar)
        vista.once('idle', () => {
          try {
            const imagen = vista.getCanvas().toDataURL('image/jpeg', 0.88);
            void alTerminar(imagen.startsWith('data:image/jpeg') ? imagen : null);
          } catch {
            void alTerminar(null);
          }
        });
    } catch {
      void alTerminar?.(null);
      void alFallar?.();
    }
    return () => {
      editor.current = null;
      mapa?.remove();
    };
  }, [puntos, alTerminar, alMover, alFallar]);
  return (
    <div
      ref={contenedor}
      style={{
        width: alMover ? '100%' : 400,
        height: alMover ? '100%' : 300,
        position: 'absolute',
        inset: 0,
        touchAction: 'none',
      }}
    />
  );
}

function dibujar(mapa: Mapa, puntos: Coordenada[], guias: Coordenada[] = []) {
  const par = (p: Coordenada) => [p.longitude, p.latitude];
  mapa
    .getSource<GeoJSONSource>('linea')
    ?.setData({ type: 'LineString', coordinates: puntos.map(par) });
  mapa
    .getSource<GeoJSONSource>('guias')
    ?.setData({ type: 'MultiPoint', coordinates: guias.map(par) });
}

function editarLinea(mapa: Mapa, leer: () => Props) {
  const coordenada = ({ lat, lng }: { lat: number; lng: number }) => ({
    latitude: lat,
    longitude: lng,
  });
  const canvas = mapa.getCanvas();
  function posicion(e: PointerEvent): [number, number] {
    const rect = canvas.getBoundingClientRect();
    return [e.clientX - rect.left, e.clientY - rect.top];
  }
  let pendiente = false;
  let arrastre:
    | {
        inicio: [number, number];
        indice: number;
        id: number;
        mover: NonNullable<ReturnType<typeof tomarTramo>>;
      }
    | undefined;
  function restaurar() {
    dibujar(mapa, leer().puntos, leer().guias);
  }
  function cancelar() {
    if (!arrastre) return;
    restaurar();
    arrastre = undefined;
    mapa.dragPan.enable();
  }
  canvas.addEventListener('pointerdown', (e) => {
    cancelar();
    if (pendiente || !e.isPrimary || e.button !== 0 || !mapa.getLayer('linea-ruta')) return;
    const [x, y] = posicion(e);
    const capas = mapa.queryRenderedFeatures(
      [
        [x - 10, y - 10],
        [x + 10, y + 10],
      ],
      {
        layers: ['origen', 'destino', 'linea-ruta'],
      },
    );
    if (!capas.length || capas.some((c) => c.layer.id !== 'linea-ruta')) return;
    const { puntos, guias = [] } = leer();
    const indice = guias.findIndex((p) => {
      const pixel = mapa.project([p.longitude, p.latitude]);
      return Math.hypot(pixel.x - x, pixel.y - y) < 14;
    });
    const inicio = mapa.unproject([x, y]);
    const mover = tomarTramo(
      puntos,
      guias[indice] ?? coordenada(inicio),
      inicio.distanceTo(mapa.unproject([x + 70, y])),
    );
    if (!mover) return;
    canvas.setPointerCapture(e.pointerId);
    mapa.dragPan.disable();
    arrastre = { inicio: [x, y], mover, indice, id: e.pointerId };
  });
  canvas.addEventListener('pointermove', (e) => {
    if (arrastre?.id !== e.pointerId) return;
    const hasta = coordenada(mapa.unproject(posicion(e)));
    const guias = [...(leer().guias ?? [])];
    guias[arrastre.indice < 0 ? guias.length : arrastre.indice] = hasta;
    dibujar(mapa, arrastre.mover(hasta), guias);
  });
  canvas.addEventListener('pointerup', (e) => {
    if (arrastre?.id !== e.pointerId) return;
    const { inicio, indice } = arrastre;
    const [x, y] = posicion(e);
    arrastre = undefined;
    mapa.dragPan.enable();
    if (
      Math.hypot(x - inicio[0], y - inicio[1]) >= 6 &&
      x >= 0 &&
      y >= 0 &&
      x <= canvas.clientWidth &&
      y <= canvas.clientHeight
    ) {
      pendiente = true;
      void leer()
        .alMover?.(coordenada(mapa.unproject(inicio)), coordenada(mapa.unproject([x, y])), indice)
        .finally(() => {
          pendiente = false;
          if (canvas.isConnected) restaurar();
        });
    } else restaurar();
  });
  canvas.addEventListener('lostpointercapture', cancelar);
  canvas.addEventListener('pointercancel', cancelar);
}
