import AsyncStorage from '@react-native-async-storage/async-storage';
import { useFocusEffect } from 'expo-router';
import { useCallback, useRef, useState } from 'react';

import { avisarError } from '@/lib/avisos';
import { ErrorDatos } from '@/lib/datos/error';
import { destinoComercial, type Anuncio } from '@/lib/promociones';
import { useAppStore } from '@/store/app-store';

type Referencia = Pick<Anuncio, 'id' | 'marca' | 'enlace'>;
type Preferencias = { gusta: boolean; guardado: boolean };
const vacio = { gusta: false, guardado: false };

// No almacenar archivos, firmas de Storage ni el texto privado de la vista previa.
export function useAnunciosLocales(anuncio?: Referencia) {
  const yo = useAppStore((s) => s.yo?.id);
  const prefijo = `motoya:ads:${yo}:`;
  const [estado, actualizar] = useState(vacio);
  const [lista, listar] = useState<Referencia[]>([]);
  const ocupado = useRef(false);
  const id = anuncio?.id;
  useFocusEffect(
    useCallback(() => {
      let vigente = true;
      async function leer() {
        if (!yo) return;
        if (id) {
          const valor = await AsyncStorage.getItem(prefijo + id);
          if (vigente) actualizar(valor ? JSON.parse(valor) : vacio);
        } else {
          const claves = (await AsyncStorage.getAllKeys()).filter((k) => k.startsWith(prefijo));
          const datos = await AsyncStorage.multiGet(claves);
          if (vigente)
            listar(
              datos.flatMap(([, valor]) => {
                const a = valor && JSON.parse(valor);
                return a?.guardado && typeof a.marca === 'string'
                  ? [{ id: a.id, marca: a.marca, enlace: destinoComercial(a.enlace) }]
                  : [];
              }),
            );
        }
      }
      void leer().catch(avisarError);
      return () => {
        vigente = false;
      };
    }, [yo, prefijo, id]),
  );

  async function cambiar(campo: keyof Preferencias, referencia = anuncio) {
    if (!yo || !referencia || ocupado.current) return;
    ocupado.current = true;
    try {
      const { id, marca, enlace } = referencia;
      const clave = prefijo + id;
      const valor = await AsyncStorage.getItem(clave);
      const actual: Preferencias = valor ? JSON.parse(valor) : vacio;
      const nuevo = { ...actual, [campo]: !actual[campo] };
      if (!nuevo.gusta && !nuevo.guardado) await AsyncStorage.removeItem(clave);
      else
        await AsyncStorage.setItem(
          clave,
          JSON.stringify({ ...nuevo, id, marca, enlace: nuevo.guardado ? enlace : undefined }),
        );
      actualizar(nuevo);
      if (!nuevo.guardado) listar((prev) => prev.filter((a) => a.id !== id));
    } catch {
      avisarError(new ErrorDatos('No pudimos guardar el cambio en este dispositivo.'));
    } finally {
      ocupado.current = false;
    }
  }
  return { ...estado, cambiar, lista };
}
