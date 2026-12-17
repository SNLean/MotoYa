import { useFocusEffect } from 'expo-router';
import { useCallback, useEffect, useRef, useState } from 'react';
import { AppState } from 'react-native';

import { cargarFaltantes } from '@/lib/datos/publicaciones';
import { avisarError } from '@/lib/avisos';
import { ErrorDatos } from '@/lib/datos/error';
import { INTERVALO, prepararAnuncio, type Asignacion, type FilaMuro } from '@/lib/promociones';
import { supabase } from '@/lib/supabase';
import { useAppStore } from '@/store/app-store';

export const visibilidadMuro = { minimumViewTime: 500, viewAreaCoveragePercentThreshold: 40 };

async function firmarMedios(rutas: string[]) {
  if (!supabase) return [];
  const { data, error } = await supabase.storage.from('ads').createSignedUrls(rutas, 1800);
  return error ? [] : data.map((f) => f.signedUrl ?? '');
}

export function registrarPromocion(publicacion: string, clic: boolean) {
  // Una falla de métricas no bloquea la lectura ni la navegación.
  void supabase?.rpc('registrar_promocion', { publicacion, clic }).then(
    () => {},
    () => {},
  );
}

export function usePromociones(filtrado: boolean) {
  const catalogo = useAppStore((s) => s.promociones);
  const yo = useAppStore((s) => s.yo?.id);
  const [visibles, ver] = useState<FilaMuro[]>([]);
  const [enInicio, enfocar] = useState(false);
  const [asignadas, asignar] = useState(new Map<number, Asignacion>());
  const [ronda, reiniciar] = useState(catalogo);
  if (ronda !== catalogo) {
    reiniciar(catalogo);
    asignar(new Map());
    ver([]);
  }
  const turno = useRef({
    catalogo,
    yo,
    solicitados: new Set<number>(),
    vistas: new Set<string>(),
    ids: [] as string[],
    anterior: null as string | null,
    cola: Promise.resolve(),
  });
  const activo = useRef(false);
  useFocusEffect(
    useCallback(() => {
      function actualizar() {
        activo.current = AppState.currentState === 'active';
        enfocar(activo.current);
      }
      actualizar();
      const sub = AppState.addEventListener('change', actualizar);
      return () => {
        sub.remove();
        activo.current = false;
        enfocar(false);
      };
    }, []),
  );

  const alVer = useCallback(({ viewableItems }: { viewableItems: { item: FilaMuro }[] }) => {
    ver(viewableItems.map((v) => v.item));
  }, []);

  useEffect(() => {
    const vencimientos = Array.from(asignadas.values(), (a) =>
      typeof a === 'string' ? Infinity : a.vence,
    );
    const proximo = Math.min(...vencimientos);
    if (!Number.isFinite(proximo)) return;
    const timer = setTimeout(
      () => {
        asignar(
          (prev) =>
            new Map([...prev].filter(([, a]) => typeof a === 'string' || a.vence > Date.now())),
        );
      },
      Math.max(0, proximo - Date.now()),
    );
    return () => clearTimeout(timer);
  }, [asignadas]);

  // Solo en desarrollo: el autor puede revisar su último aviso sin reservar un turno.
  useEffect(() => {
    const cliente = supabase;
    if (
      !__DEV__ ||
      !cliente ||
      !yo ||
      !catalogo ||
      filtrado ||
      !enInicio ||
      process.env.EXPO_PUBLIC_SUPABASE_URL !== 'https://dymrcirmlvkwwowwixls.supabase.co'
    )
      return;
    let vigente = true;
    async function previsualizar() {
      const { data } = await cliente!.rpc('banco_anuncios');
      if (!vigente || !Array.isArray(data)) return;
      const hoy = new Date(Date.now() - 3 * 3_600_000).toISOString().slice(0, 10);
      const anuncio = data.find(
        (a) =>
          a.solicitante === yo &&
          a.estado === 'activo' &&
          (!a.inicio || a.inicio <= hoy) &&
          (!a.fin || a.fin >= hoy),
      );
      const previa =
        anuncio &&
        (await prepararAnuncio({ id: anuncio.id, marca: anuncio.marca, anuncio }, firmarMedios));
      if (!vigente || useAppStore.getState().yo?.id !== yo) return;
      asignar((prev) => {
        const siguiente = new Map(prev);
        if (previa) siguiente.set(0, { ...previa, vistaPrevia: true });
        else siguiente.delete(0);
        return siguiente;
      });
    }
    void previsualizar().catch(() => {});
    return () => {
      vigente = false;
    };
  }, [catalogo, yo, filtrado, enInicio]);

  useEffect(() => {
    const cliente = supabase;
    if (!cliente || !yo || filtrado || !enInicio || !catalogo) return;
    if (turno.current.catalogo !== catalogo || turno.current.yo !== yo) {
      turno.current = {
        catalogo,
        yo,
        solicitados: new Set(),
        vistas: new Set(),
        ids: [],
        anterior: null,
        cola: Promise.resolve(),
      };
    }
    const sesion = turno.current;
    function vigente() {
      const estado = useAppStore.getState();
      return estado.yo?.id === yo && estado.promociones === catalogo;
    }
    for (const { publicacion, anuncio, posicion, marca } of visibles) {
      if (anuncio?.vistaPrevia) continue;
      const item = anuncio ?? publicacion;
      if (
        marca &&
        asignadas.get(posicion) === (anuncio ?? item.id) &&
        !sesion.vistas.has(item.id)
      ) {
        sesion.vistas.add(item.id);
        registrarPromocion(item.id, false);
      }
      if (marca || posicion % INTERVALO !== 0 || sesion.solicitados.has(posicion)) continue;
      sesion.solicitados.add(posicion);
      // Pedir un solo lugar al llegar a la octava publicación, nunca al precargar la lista.
      sesion.cola = sesion.cola
        .then(async () => {
          if (!vigente() || !activo.current) {
            sesion.solicitados.delete(posicion);
            return;
          }
          const { data } = await cliente.rpc('elegir_promocion', {
            excluir: sesion.ids,
            anterior: sesion.anterior,
          });
          if (!data || !vigente()) return;
          if (sesion.ids.includes(data.id)) return;
          if (data.anuncio) {
            const aviso = await prepararAnuncio(data, firmarMedios);
            if (!aviso || !vigente()) return;
            sesion.ids.push(aviso.id);
            sesion.anterior = null;
            asignar((prev) => new Map(prev).set(posicion, aviso));
            return;
          }
          const promo = catalogo.find((p) => p.id === data.id && p.marca === data.marca);
          if (!promo) return;
          sesion.ids.push(promo.id);
          sesion.anterior = promo.autor;
          const faltan = await cargarFaltantes([promo.id], useAppStore.getState().publicaciones);
          if (!vigente()) return;
          const estado = useAppStore.getState();
          if (faltan.length && !estado.publicaciones.some((p) => p.id === promo.id)) {
            estado.recibirPublicaciones([...estado.publicaciones, ...faltan]);
          }
          asignar((prev) => new Map(prev).set(posicion, promo.id));
        })
        .catch(() => {
          /* El Muro funciona sin promociones. */
        });
    }
  }, [catalogo, yo, filtrado, enInicio, visibles, asignadas]);

  async function ocultar(posicion: number) {
    const pieza = asignadas.get(posicion);
    if (!pieza || !supabase || !yo || useAppStore.getState().yo?.id !== yo) return;
    try {
      if (typeof pieza === 'string' || !pieza.vistaPrevia) {
        const { error } = await supabase.rpc('ocultar_promocion', {
          publicacion: typeof pieza === 'string' ? pieza : pieza.id,
        });
        if (error) throw error;
      }
      if (useAppStore.getState().yo?.id !== yo) return;
      asignar((prev) => {
        if (prev.get(posicion) !== pieza) return prev;
        const nuevas = new Map(prev);
        nuevas.delete(posicion);
        return nuevas;
      });
    } catch {
      avisarError(new ErrorDatos('No pudimos ocultar la publicidad. Volvé a intentar.'));
    }
  }
  return { asignadas, alVer, visibles, enInicio, ocultar };
}
