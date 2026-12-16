import AsyncStorage from '@react-native-async-storage/async-storage';
import { useCallback, useEffect, useState } from 'react';

import { avisarError } from '@/lib/avisos';
import { ErrorDatos } from '@/lib/datos/error';

const vacios: ReadonlySet<string> = new Set();

// La carga y cada lectura-modificación-escritura se ordenan incluso al remontar la pantalla.
let cola = Promise.resolve();

function consultar(cuenta: string, mostrar: (ids: ReadonlySet<string>) => void, alternar?: string) {
  const clave = `motoya:market:favoritos:${cuenta}`;
  cola = cola
    .then(async () => {
      const valor = await AsyncStorage.getItem(clave);
      const datos: unknown = valor === null ? [] : JSON.parse(valor);
      if (!Array.isArray(datos) || !datos.every((id) => typeof id === 'string')) {
        throw new Error('Favoritos inválidos');
      }
      const ids = new Set<string>(datos);
      if (alternar !== undefined) {
        if (!ids.delete(alternar)) ids.add(alternar);
        await AsyncStorage.setItem(clave, JSON.stringify([...ids]));
      }
      mostrar(ids);
    })
    .catch(() =>
      avisarError(new ErrorDatos('No pudimos acceder a tus favoritos en este dispositivo.')),
    );
}

export function useFavoritosMarket(cuenta: string | undefined): {
  favoritos: ReadonlySet<string>;
  alternar: (id: string) => void;
} {
  const [estado, actualizar] = useState<{ cuenta: string; ids: ReadonlySet<string> }>();
  const consultarCuenta = useCallback(
    (id?: string) => {
      if (cuenta) consultar(cuenta, (ids) => actualizar({ cuenta, ids }), id);
    },
    [cuenta],
  );

  useEffect(() => {
    consultarCuenta();
  }, [consultarCuenta]);

  return {
    favoritos: estado && estado.cuenta === cuenta ? estado.ids : vacios,
    alternar: consultarCuenta,
  };
}
