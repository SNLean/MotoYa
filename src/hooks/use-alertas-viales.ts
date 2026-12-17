import { useFocusEffect } from 'expo-router';
import { useCallback, useEffect, useRef, useState } from 'react';
import { AppState } from 'react-native';
import type { AlertaVial } from '@/lib/alertas-viales';
import { supabase } from '@/lib/supabase';
import { useAppStore } from '@/store/app-store';

export function useAlertasViales() {
  const yo = useAppStore((s) => s.yo?.id);
  const bloqueados = useAppStore((s) => s.bloqueados);
  const [datos, setDatos] = useState<{ cuenta: string; filas: AlertaVial[] }>();
  const [error, setError] = useState(false);
  const recargar = useRef<() => void>(() => {});
  const actualizar = () => recargar.current();

  useFocusEffect(
    useCallback(() => {
      if (!supabase || !yo) return;
      const cliente = supabase;
      const cuenta = yo;
      let activo = true;
      let turno = 0;
      async function cargar() {
        const pedido = ++turno;
        const filas: AlertaVial[] = [];
        for (let inicio = 0; activo; inicio += 250) {
          const { data, error } = await cliente
            .from('alertas_viales')
            .select('id,tipo,autor,creada,vence,latitud,longitud')
            .order('creada', { ascending: false })
            .order('id')
            .range(inicio, inicio + 249)
            .returns<AlertaVial[]>();
          if (!activo || turno !== pedido) return;
          setError(!!error);
          if (error) return;
          filas.push(...data);
          if (data.length < 250) break;
        }
        if (activo)
          setDatos({ cuenta, filas: filas.filter((a) => !bloqueados?.includes(a.autor)) });
      }
      recargar.current = cargar;
      // Agrupar ráfagas (p. ej., limpieza de vencidas) y descartar páginas anteriores al cambio.
      let sincronizacion: ReturnType<typeof setTimeout> | undefined;
      function sincronizar() {
        if (!activo) return;
        turno++;
        clearTimeout(sincronizacion);
        sincronizacion = setTimeout(cargar, 250);
      }
      const canal = cliente
        .channel(`alertas-viales-${yo}`)
        .on(
          'postgres_changes',
          { schema: 'public', table: 'alertas_viales', event: '*' },
          sincronizar,
        )
        .subscribe((estado) => {
          if (estado === 'SUBSCRIBED') void cargar();
        });
      const sub = AppState.addEventListener('change', (estado) => {
        if (estado === 'active') void cargar();
      });
      const respaldo = setInterval(() => {
        if (AppState.currentState === 'active') void cargar();
      }, 60000);
      void cargar();
      return () => {
        activo = false;
        recargar.current = () => {};
        clearTimeout(sincronizacion);
        clearInterval(respaldo);
        sub.remove();
        void cliente.removeChannel(canal);
      };
    }, [yo, bloqueados]),
  );

  useEffect(() => {
    if (!datos?.filas.length) return;
    const vence = datos.filas.reduce((min, a) => Math.min(min, Date.parse(a.vence)), Infinity);
    const timer = setTimeout(
      () =>
        setDatos(
          (d) => d && { ...d, filas: d.filas.filter((a) => Date.parse(a.vence) > Date.now()) },
        ),
      Math.max(1, vence - Date.now()),
    );
    return () => clearTimeout(timer);
  }, [datos]);

  const alertas =
    datos && datos.cuenta === yo ? datos.filas.filter((a) => !bloqueados?.includes(a.autor)) : [];
  return { alertas, actualizar, error };
}
