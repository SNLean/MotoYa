import { useEffect, useState } from 'react';
import { StyleSheet, View } from 'react-native';
import Animated from 'react-native-reanimated';

import { ThemedText } from '@/components/themed-text';
import { Button } from '@/components/ui/button';
import { APARECE, APARECE_ERROR } from '@/constants/movimiento';
import { Spacing } from '@/constants/theme';
import { formatearDistancia, formatearDuracion, formatearPrecio } from '@/lib/formato';
import { hayPrecioSugerido, sugerirPrecio, type PrecioSugerido } from '@/lib/precio-sugerido';
import { crearTurnos } from '@/lib/ruta';

type Props = {
  origen: string;
  destino: string;
  /** Llega el precio sugerido: el formulario lo pone en «¿Cuánto ofrecés?». */
  onSugerido: (precio: number) => void;
};

/** Para qué origen y destino es lo que se muestra: si se editan, deja de valer. */
type Estado =
  | { tipo: 'calculando'; para: string }
  | { tipo: 'sugerido'; para: string; sugerido: PrecioSugerido }
  | { tipo: 'error'; para: string; mensaje: string };

/**
 * «Calcular precio sugerido» en el formulario de un pedido (decisión
 * docs/decisiones/0019): el precio sale de los kilómetros y los minutos de la
 * ruta en moto, y quien pide lo puede cambiar. Solo en el teléfono y con
 * Supabase: en la web no hay buscador de direcciones y en modo de prueba no hay
 * ruta por las calles.
 */
export function SugerirPrecio({ origen, destino, onSugerido }: Props) {
  const [turnos] = useState(crearTurnos);
  const [estado, setEstado] = useState<Estado | null>(null);
  const para = `${origen.trim()}\n${destino.trim()}`;
  const vigente = estado?.para === para ? estado : null;

  // Si se edita el origen o el destino, la respuesta que está en camino ya no sirve.
  useEffect(() => {
    turnos.nuevo();
  }, [para, turnos]);

  if (!hayPrecioSugerido) return null;

  const calcular = async () => {
    const turno = turnos.nuevo();
    setEstado({ tipo: 'calculando', para });
    try {
      const sugerido = await sugerirPrecio(origen.trim(), destino.trim());
      if (!turnos.esElUltimo(turno)) return;
      setEstado({ tipo: 'sugerido', para, sugerido });
      onSugerido(sugerido.precio);
    } catch (error) {
      if (!turnos.esElUltimo(turno)) return;
      const mensaje = error instanceof Error ? error.message : 'No pudimos calcular el precio.';
      setEstado({ tipo: 'error', para, mensaje });
    }
  };

  return (
    <View style={styles.contenedor}>
      <Button
        titulo="Calcular precio sugerido"
        icono="ruta"
        variante="secundario"
        compacto
        cargando={vigente?.tipo === 'calculando'}
        deshabilitado={!origen.trim() || !destino.trim()}
        onPress={calcular}
      />
      {vigente?.tipo === 'sugerido' ? (
        <Animated.View entering={APARECE}>
          <ThemedText type="small" accessibilityLiveRegion="polite">
            Sugerido: {formatearPrecio(vigente.sugerido.precio)}, por{' '}
            {formatearDistancia(vigente.sugerido.distanciaMetros)} y{' '}
            {formatearDuracion(vigente.sugerido.duracionSegundos)} en moto. Podés ofrecer otro
            precio.
          </ThemedText>
        </Animated.View>
      ) : vigente?.tipo === 'error' ? (
        <Animated.View entering={APARECE_ERROR}>
          <ThemedText type="small" themeColor="danger" accessibilityLiveRegion="polite">
            {vigente.mensaje}
          </ThemedText>
        </Animated.View>
      ) : (
        // Se ve antes de tocar el botón, que es lo que manda las direcciones.
        <ThemedText type="caption" themeColor="textSecondary">
          Para calcularlo, el origen y el destino pasan por el buscador del teléfono y por nuestro
          servidor de rutas o el de Stadia Maps. No los guardamos.
        </ThemedText>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  contenedor: {
    gap: Spacing.two,
  },
});
