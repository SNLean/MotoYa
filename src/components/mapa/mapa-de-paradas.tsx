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
import { categoriasViales } from '@/lib/alertas-viales';
import { calleBajoLaMoto } from '@/lib/indicaciones';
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
import { registrarSurtidor } from './surtidor';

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

function camaraDelConductor(
  conductor: NonNullable<PropsDelMapa['conductor']>,
  alto: number,
  arriba: number,
  abajo: number,
) {
  const libre = Math.max(0, alto - arriba - abajo);
  return {
    center: [conductor.longitude, conductor.latitude] as [number, number],
    zoom: 17.5,
    pitch: 55,
    bearing: conductor.rumbo,
    padding: { top: arriba + libre * 0.54, bottom: abajo, left: 0, right: 0 },
  };
}

/** Estilo vacío para arrancar: el de verdad llega con los datos, en cuanto el mapa está listo. */
const SIN_ESTILO = { version: 8 as const, sources: {}, layers: [] };

export default function MapaDeParadas({
  marcas: marcasRecibidas,
  onVerAlertas,
  onCalle,
  ubicacion: ubicacionQueLlega,
  destino: destinoQueLlega,
  yendo,
  ruta: rutaQueLlega,
  vistaAerea,
  conductor: conductorRecibido,
  inicio: inicioRecibido,
  sinMovimiento,
  margenAbajo,
  margenArriba,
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
  const conductor = useMismoContenido(conductorRecibido);
  const inicio = useMismoContenido(inicioRecibido);
  const referencia = conductor ?? inicio;
  const marcas = useMismoContenido(marcasRecibidas);
  const verAlertas = useRef(onVerAlertas);
  const informarCalle = useRef(onCalle);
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
    verAlertas.current = onVerAlertas;
    informarCalle.current = onCalle;
  }, [onElegirPunto, onAbrirEnlace, onListo, onVerAlertas, onCalle]);

  useEffect(() => {
    if (!mapa || !conductor) return;
    const leer = () => {
      if (!mapa.getSource('openmaptiles')) return;
      const vias = mapa.querySourceFeatures('openmaptiles', { sourceLayer: 'transportation_name' });
      void informarCalle.current(calleBajoLaMoto(conductor, vias));
    };
    leer();
    mapa.once('idle', leer);
    return () => {
      mapa.off('idle', leer);
    };
  }, [mapa, conductor]);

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
      dragRotate: true,
      pitchWithRotate: false,
      touchPitch: false,
    });
    registrarSurtidor(nuevo);
    nuevo.on('load', () => setMapa(nuevo));
    return () => {
      setMapa(null);
      nuevo.remove();
    };
  }, []);

  // Con cada cambio el estilo se arma entero; MapLibre aplica solo la diferencia.
  const puntoGps = conductor ? null : ubicacion;
  useEffect(() => {
    if (!mapa) return;
    const linea = puntosDeLaLinea(puntoGps, destino, yendo, ruta);
    mapa.setStyle(estiloDelMapa({ linea, ubicacion: puntoGps }), {
      diff: true,
    });
  }, [mapa, puntoGps, destino, yendo, ruta]);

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
    const punto = mapa.project([longitude, latitude]);
    if (
      !ruta &&
      (!mapa.getBounds().contains([longitude, latitude]) ||
        punto.y < margenArriba + 20 ||
        punto.y > mapa.getContainer().clientHeight - margenAbajo - 20)
    ) {
      const centro = { center: [longitude, latitude] as [number, number] };
      if (sinMovimiento) mapa.jumpTo(centro);
      else mapa.easeTo({ ...centro, duration: DURACION_MS });
    }
    return () => {
      marcador.remove();
    };
  }, [mapa, destino, sinMovimiento, margenArriba, margenAbajo, ruta]);

  const camaraAnterior = useRef<{
    center: LngLat;
    zoom: number;
    bearing: number;
    pitch: number;
  } | null>(null);
  const moto = useRef<Marker | null>(null);
  useEffect(
    () => () => {
      moto.current?.remove();
      moto.current = null;
    },
    [mapa],
  );
  // La hoja de abajo tapa el mapa: el centro y el encuadre de la ruta quedan
  // por encima, y la ruta se vuelve a encuadrar cuando la hoja cambia de alto.
  useEffect(() => {
    if (!mapa) return;
    if (referencia) {
      camaraAnterior.current = null;
      const camara = camaraDelConductor(
        referencia,
        mapa.getContainer().clientHeight,
        margenArriba,
        margenAbajo,
      );
      const entrando = !moto.current;
      moto.current ??= new Marker({
        element: marcadorDeMoto(),
        subpixelPositioning: true,
        rotationAlignment: 'map',
        pitchAlignment: 'viewport',
      })
        .setLngLat(camara.center)
        .addTo(mapa);
      const marcador = moto.current;
      marcador.getElement().setAttribute('aria-label', inicio ? 'Inicio de la ruta' : 'Tu moto');
      // El centro de la cámara se desplaza con el padding. Seguirlo durante
      // la misma transición evita adelantar la moto un segundo de GPS.
      const seguir = () => {
        marcador.setLngLat(mapa.getCenter()).setRotation(mapa.getBearing());
      };
      const terminar = () => {
        mapa.off('move', seguir);
        mapa.off('moveend', terminar);
      };
      if (entrando || sinMovimiento) marcador.setLngLat(camara.center).setRotation(camara.bearing);
      else {
        mapa.stop();
        mapa.on('move', seguir);
        mapa.on('moveend', terminar);
      }
      mapa.easeTo({
        ...camara,
        duration: sinMovimiento ? 0 : entrando ? 600 : 950,
        ...(!entrando && { easing: (t: number) => t }),
      });
      return terminar;
    }
    if (moto.current) {
      moto.current.remove();
      moto.current = null;
      if (!vistaAerea) mapa.jumpTo({ pitch: 0, bearing: 0 });
    }
    if (!ruta) camaraAnterior.current = null;
    // La cámara inclinada se reconstruye desde el GPS al reanudar. No guardar
    // esa posición: puede quedar atrás o perderse la señal en la vista aérea.
    if (vistaAerea && ruta && !camaraAnterior.current && mapa.getPitch() === 0) {
      camaraAnterior.current = {
        center: mapa.getCenter(),
        zoom: mapa.getZoom(),
        bearing: mapa.getBearing(),
        pitch: mapa.getPitch(),
      };
    }
    if (!vistaAerea && camaraAnterior.current) {
      const anterior = camaraAnterior.current;
      camaraAnterior.current = null;
      mapa.easeTo({
        ...anterior,
        padding: { top: margenArriba, bottom: margenAbajo, left: 0, right: 0 },
        duration: sinMovimiento ? 0 : 300,
      });
      return;
    }
    encuadrar(mapa, ruta, margenAbajo, !sinMovimiento, margenArriba, vistaAerea);
  }, [mapa, ruta, margenAbajo, sinMovimiento, margenArriba, vistaAerea, referencia, inicio]);

  useEffect(() => {
    if (!mapa || !marcas.length) return;
    const visibles: Marker[] = [];
    function limpiar() {
      for (const marcador of visibles) marcador.remove();
      visibles.length = 0;
    }
    const dibujar = () => {
      limpiar();
      const grupos: { x: number; y: number; ids: string[] }[] = [];
      const limites = mapa.getBounds();
      for (const m of marcas) {
        const punto: [number, number] = [m.longitud, m.latitud];
        if (!limites.contains(punto)) continue;
        const { x, y } = mapa.project(punto);
        const grupo = grupos.find((g) => Math.hypot(g.x - x, g.y - y) < 40);
        if (grupo) {
          grupo.ids.push(m.id);
          continue;
        }
        const ids = [m.id];
        grupos.push({ x, y, ids });
        const categoria = categoriasViales[m.tipo];
        const boton = document.createElement('button');
        boton.type = 'button';
        boton.setAttribute('aria-label', categoria.nombre);
        boton.textContent = categoria.icono;
        boton.style.cssText =
          'width:42px;height:42px;border-radius:50%;background:#fff;border:2px solid #ffb326;box-shadow:0 2px 6px #0004;font-size:22px;cursor:pointer;padding:0;z-index:2;touch-action:manipulation';
        for (const evento of ['touchstart', 'mousedown', 'dblclick']) {
          boton.addEventListener(evento, (e) => e.stopPropagation());
        }
        boton.onclick = (e) => {
          e.stopPropagation();
          void verAlertas.current(ids);
        };
        visibles.push(
          new Marker({ element: boton, anchor: 'center' }).setLngLat(punto).addTo(mapa),
        );
      }
      grupos.forEach(({ ids }, i) => {
        if (ids.length === 1) return;
        const boton = visibles[i].getElement();
        boton.setAttribute('aria-label', `${ids.length} avisos viales`);
        const cantidad = document.createElement('span');
        cantidad.style.cssText =
          'position:absolute;top:-6px;right:-6px;background:#20231f;color:white;border-radius:14px;padding:3px 6px;font:bold 12px sans-serif';
        cantidad.textContent = String(ids.length);
        boton.append(cantidad);
      });
    };
    dibujar();
    mapa.on('moveend', dibujar);
    return () => {
      mapa.off('moveend', dibujar);
      limpiar();
    };
  }, [mapa, marcas]);

  // Los créditos quedan por encima del botón de reportes.
  useEffect(() => {
    const creditos = mapa
      ?.getContainer()
      .querySelector<HTMLElement>('.maplibregl-ctrl-bottom-right');
    if (creditos) creditos.style.bottom = `${margenAbajo + 78}px`;
  }, [mapa, margenAbajo]);

  // La primera vez que se sabe dónde estás, el mapa va ahí.
  useEffect(() => {
    if (!mapa || !ubicacion || yaCentrado.current) return;
    yaCentrado.current = true;
    if (destino) return;
    const centro = {
      center: [ubicacion.longitude, ubicacion.latitude] as [number, number],
      zoom: ZOOM_EN_TU_UBICACION,
    };
    if (sinMovimiento) mapa.jumpTo(centro);
    else mapa.flyTo({ ...centro, duration: DURACION_MS });
  }, [mapa, ubicacion, sinMovimiento, destino]);

  function volverAMiUbicacion() {
    if (!mapa) return;
    const duration = sinMovimiento ? 0 : 300;
    if (referencia) {
      const camara = camaraDelConductor(
        referencia,
        mapa.getContainer().clientHeight,
        margenArriba,
        margenAbajo,
      );
      mapa.stop();
      moto.current?.setLngLat(camara.center).setRotation(camara.bearing);
      mapa.easeTo({ ...camara, duration });
    } else if (ubicacion) {
      mapa.easeTo({
        center: [ubicacion.longitude, ubicacion.latitude],
        zoom: Math.max(mapa.getZoom(), ZOOM_EN_TU_UBICACION),
        bearing: 0,
        pitch: 0,
        duration,
      });
    } else {
      mapa.resetNorth({ duration });
    }
  }

  const aguja = useRef<SVGSVGElement>(null);
  useEffect(() => {
    if (!mapa) return;
    const orientar = () => {
      if (aguja.current) aguja.current.style.transform = `rotate(${-mapa.getBearing()}deg)`;
    };
    orientar();
    mapa.on('rotate', orientar);
    return () => {
      mapa.off('rotate', orientar);
    };
  }, [mapa, vistaAerea]);

  return (
    <>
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
      {mapa && !vistaAerea && (
        <button
          type="button"
          aria-label={
            conductor
              ? 'Volver a la vista del conductor'
              : ubicacion
                ? 'Centrar en mi ubicación'
                : 'Orientar al norte'
          }
          onClick={volverAMiUbicacion}
          style={{
            position: 'absolute',
            top: margenArriba + 14,
            left: 16,
            width: 50,
            height: 50,
            borderRadius: '50%',
            background: '#fff',
            border: 0,
            boxShadow: '0 2px 8px #0004',
            display: 'grid',
            placeItems: 'center',
            cursor: 'pointer',
            padding: 0,
          }}>
          <svg ref={aguja} aria-hidden="true" width="30" height="30" viewBox="0 0 32 32">
            <path fill="#d3d7db" d="M8 16 16 2 24 16 16 30Z" />
            <path fill="#e23530" d="M8 16 16 2 24 16 16 13Z" />
          </svg>
        </button>
      )}
    </>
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

function marcadorDeMoto() {
  const moto = document.createElement('div');
  moto.setAttribute('role', 'img');
  moto.style.pointerEvents = 'none';
  moto.innerHTML = `<svg width="56" height="68" viewBox="0 0 56 68" style="display:block">
    <ellipse cx="28" cy="50" rx="26" ry="13" fill="#132536" opacity=".2"/>
    <circle cx="28" cy="33" r="19" fill="#1699eb" stroke="white" stroke-width="3"/>
    <g stroke="#171b20" stroke-width="2" stroke-linejoin="round">
      <rect x="23" y="42" width="10" height="23" rx="4" fill="#323438"/>
      <path d="M12 20h32M16 23l-6-12M40 23l6-12" stroke-width="3"/>
      <path d="M18 39l-3-16 6-13h14l6 13-3 16 4 12H14Z" fill="#ef392f"/>
      <path d="M18 25h20l-4 15H22Z" fill="#23292e"/>
      <circle cx="28" cy="15" r="10" fill="#30383e"/>
      <path d="M20 12q8-9 16 0" stroke="#afb8c2" fill="none"/>
      <path d="M16 44h24l-4 9H20Z" fill="#b61d23"/>
      <path d="M22 48h12" stroke="#ffb090" stroke-width="3"/>
    </g>
  </svg>`;
  return moto;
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
