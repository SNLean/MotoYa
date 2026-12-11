import { useEffect, useRef } from 'react';

/** Espera el segundo toque antes de ejecutar la acción simple de esa superficie. */
export function useToqueDoble() {
  const pendiente = useRef<ReturnType<typeof setTimeout> | null>(null);
  useEffect(
    () => () => {
      if (pendiente.current !== null) clearTimeout(pendiente.current);
    },
    [],
  );
  return (doble: () => void, simple?: () => void) => {
    if (pendiente.current !== null) {
      clearTimeout(pendiente.current);
      pendiente.current = null;
      doble();
      return;
    }
    pendiente.current = setTimeout(() => {
      pendiente.current = null;
      simple?.();
    }, 280);
  };
}
