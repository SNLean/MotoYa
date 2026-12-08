import { ActivityIndicator, Pressable, StyleSheet, View } from 'react-native';
import Animated from 'react-native-reanimated';

import { ThemedText } from '@/components/themed-text';
import { Button } from '@/components/ui/button';
import { Icon } from '@/components/ui/icon';
import { APARECE, APARECE_ERROR } from '@/constants/movimiento';
import { Radius, Spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';
import { formatearDistancia, formatearDuracion } from '@/lib/formato';
import type { Parada } from '@/lib/paradas';
import { nombreDelProveedor, type Ruta } from '@/lib/ruta';

type Props = {
  destino: Parada;
  /** Se tocó «Ir hacia»: se muestra la ruta en moto. */
  yendo: boolean;
  ruta: Ruta | null;
  cargando: boolean;
  error: string | null;
  /** Todavía no se sabe dónde estás: sin eso no hay desde dónde trazar. */
  sinUbicacion: boolean;
  /** Hay ruta por las calles (con Supabase); si no, va en línea recta. */
  porLasCalles: boolean;
  onIrHacia: () => void;
  /** Solo después de una ruta que falló y vale la pena volver a pedir. */
  onReintentar?: () => void;
  onCerrar: () => void;
};

/**
 * Lo que muestra la hoja de abajo con un punto elegido: primero una sola
 * opción, «Ir hacia»; después, la ruta en moto desde tu ubicación, con el
 * tiempo y la distancia.
 */
export function PanelDeDestino({
  destino,
  yendo,
  ruta,
  cargando,
  error,
  sinUbicacion,
  porLasCalles,
  onIrHacia,
  onReintentar,
  onCerrar,
}: Props) {
  const c = useTheme();

  return (
    <Animated.View entering={APARECE} style={styles.panel}>
      <View style={styles.encabezado}>
        <View style={styles.lugar}>
          {yendo ? (
            <ThemedText type="caption" themeColor="textSecondary">
              Tu ubicación →
            </ThemedText>
          ) : null}
          <ThemedText type="defaultBold" numberOfLines={2}>
            {destino.nombre}
          </ThemedText>
        </View>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={yendo ? 'Cancelar la ruta' : 'Cerrar'}
          onPress={onCerrar}
          hitSlop={4}
          style={({ pressed }) => [
            styles.cerrar,
            pressed && { backgroundColor: c.backgroundElement },
          ]}>
          <Icon nombre="cerrar" color={c.text} size={20} />
        </Pressable>
      </View>

      {!yendo ? (
        <>
          {porLasCalles ? (
            // Se ve antes de tocar «Ir hacia», que es lo que manda el pedido.
            <ThemedText type="caption" themeColor="textSecondary">
              Para trazar la ruta, tu ubicación y el destino pasan por nuestro servidor de rutas o
              por el de Stadia Maps, los dos en la Unión Europea. No los guardamos.
            </ThemedText>
          ) : (
            <ThemedText type="caption" themeColor="textSecondary">
              En modo de prueba, la ruta va en línea recta.
            </ThemedText>
          )}
          <Button titulo="Ir hacia" icono="ruta" onPress={onIrHacia} />
        </>
      ) : (
        <>
          <View style={styles.enMoto}>
            <View style={[styles.iconoMoto, { backgroundColor: c.primarySoft }]}>
              <Icon nombre="moto" color={c.onPrimarySoft} size={20} />
            </View>
            {ruta ? (
              <Animated.View entering={APARECE} style={styles.resumen}>
                <ThemedText type="price">{formatearDuracion(ruta.duracionSegundos)}</ThemedText>
                <ThemedText type="small" themeColor="textSecondary">
                  {formatearDistancia(ruta.distanciaMetros)} en moto
                </ThemedText>
              </Animated.View>
            ) : (
              <ThemedText type="small" themeColor="textSecondary" style={styles.resumen}>
                En moto
              </ThemedText>
            )}
          </View>

          {sinUbicacion ? (
            <ThemedText type="small" themeColor="textSecondary" accessibilityLiveRegion="polite">
              Para trazar la ruta, dejá usar tu ubicación.
            </ThemedText>
          ) : cargando ? (
            <View style={styles.trazando} accessibilityLiveRegion="polite">
              <ActivityIndicator size="small" color={c.primary} />
              <ThemedText type="small" themeColor="textSecondary">
                Trazando la ruta por las calles…
              </ThemedText>
            </View>
          ) : ruta ? (
            // El perfil de moto de Valhalla todavía es beta.
            <ThemedText type="caption" themeColor="textSecondary">
              Ruta en moto de {nombreDelProveedor(ruta)}, todavía en prueba: revisá el camino antes
              de salir.
            </ThemedText>
          ) : !porLasCalles ? (
            <ThemedText type="caption" themeColor="textSecondary">
              En modo de prueba, la ruta va en línea recta.
            </ThemedText>
          ) : null}

          {error ? (
            <Animated.View entering={APARECE_ERROR} style={styles.error}>
              <ThemedText type="small" themeColor="danger" accessibilityLiveRegion="polite">
                {error}
              </ThemedText>
              {onReintentar ? (
                <Button titulo="Probar de nuevo" icono="ruta" onPress={onReintentar} />
              ) : null}
            </Animated.View>
          ) : null}
        </>
      )}
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  panel: {
    gap: Spacing.two,
  },
  encabezado: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: Spacing.two,
  },
  lugar: {
    flex: 1,
    gap: Spacing.half,
  },
  cerrar: {
    width: 44,
    height: 44,
    marginTop: -Spacing.two,
    marginRight: -Spacing.two,
    borderRadius: Radius.small,
    alignItems: 'center',
    justifyContent: 'center',
  },
  enMoto: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.two,
  },
  iconoMoto: {
    width: 36,
    height: 36,
    borderRadius: 18,
    alignItems: 'center',
    justifyContent: 'center',
  },
  resumen: {
    flex: 1,
  },
  trazando: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.two,
  },
  error: {
    gap: Spacing.two,
  },
});
