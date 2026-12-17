import { Image } from 'expo-image';
import { useEffect, useState } from 'react';
import { ActivityIndicator, Pressable, ScrollView, StyleSheet, View } from 'react-native';
import Animated from 'react-native-reanimated';

import { ThemedText } from '@/components/themed-text';
import { Button } from '@/components/ui/button';
import { Icon } from '@/components/ui/icon';
import { APARECE, APARECE_ERROR } from '@/constants/movimiento';
import { Spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';
import { formatearDistancia, formatearDuracion, formatearHora } from '@/lib/formato';
import { categoriasViales } from '@/lib/alertas-viales';
import type { avisosDelRecorrido } from '@/lib/indicaciones';
import { nombreDelProveedor, type Ruta } from '@/lib/ruta';
import type { RutaCompartida } from '@/lib/ruta-compartida';

type Props = {
  progreso: number;
  onBuscar: () => void;
  vistaAerea: boolean;
  onCambiarVista: () => void;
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
};

export function CabeceraDeRuta({
  origen,
  nombre,
  invertida,
  onCerrar,
  onEditar,
  onInvertir,
}: {
  nombre: string;
  invertida: boolean;
  onCerrar: () => void;
  onEditar: () => void;
  origen?: string;
  onInvertir?: () => void;
}) {
  const c = useTheme();
  return (
    <View style={[styles.encabezado, { backgroundColor: c.card }]}>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel="Volver al mapa"
        onPress={onCerrar}
        style={({ pressed }) => [styles.control, pressed && styles.presionado]}>
        <Icon nombre="atras" color={c.text} size={24} />
      </Pressable>
      <View style={[styles.campos, { backgroundColor: c.backgroundElement }]}>
        <View style={{ flex: 1 }}>
          {['Origen', 'Destino'].map((etiqueta, i) => {
            const gps = i === (invertida ? 1 : 0);
            const texto = gps ? (origen ?? 'Tu ubicación') : nombre;
            return (
              <Pressable
                key={etiqueta}
                disabled={gps}
                accessibilityRole={gps ? 'text' : 'button'}
                accessibilityLabel={`${etiqueta}: ${texto}`}
                accessibilityHint={gps ? undefined : 'Cambiar ubicación'}
                onPress={onEditar}
                style={({ pressed }) => [
                  styles.lugar,
                  i === 1 && {
                    borderTopWidth: StyleSheet.hairlineWidth,
                    borderColor: c.borderStrong,
                  },
                  pressed && styles.presionado,
                ]}>
                <Icon
                  nombre={gps ? 'ubicacionActual' : 'origen'}
                  color={c.textSecondary}
                  size={20}
                />
                <ThemedText numberOfLines={1} style={{ flex: 1 }}>
                  {texto}
                </ThemedText>
              </Pressable>
            );
          })}
        </View>
        {onInvertir && (
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Intercambiar origen y destino"
            onPress={onInvertir}
            style={({ pressed }) => [styles.control, pressed && styles.presionado]}>
            <Icon nombre="invertir" color={c.text} size={23} />
          </Pressable>
        )}
      </View>
    </View>
  );
}

/**
 * Lo que muestra la hoja de abajo con un punto elegido: primero una sola
 * opción, «Ir hacia»; después, la ruta en moto desde tu ubicación, con el
 * tiempo y la distancia.
 */
export function PanelDeDestino({
  progreso,
  onBuscar,
  vistaAerea,
  onCambiarVista,
  yendo,
  ruta,
  cargando,
  error,
  sinUbicacion,
  porLasCalles,
  onIrHacia,
  onReintentar,
}: Props) {
  const c = useTheme();
  const segundos = (ruta?.duracionSegundos ?? 0) * (1 - progreso);
  const [ahora, reloj] = useState(Date.now);
  useEffect(() => {
    if (!ruta) return;
    const timer = setInterval(() => reloj(Date.now()), 10000);
    return () => clearInterval(timer);
  }, [ruta]);
  const llegada = formatearHora(ahora + segundos * 1000);

  return (
    <Animated.View entering={APARECE} style={styles.panel}>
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
            {!vistaAerea && ruta && (
              <Pressable
                accessibilityRole="button"
                accessibilityLabel="Buscar otro destino"
                onPress={onBuscar}
                style={[
                  styles.control,
                  { borderRadius: 22, backgroundColor: c.backgroundElement },
                ]}>
                <Icon nombre="buscar" color={c.textSecondary} size={24} />
              </Pressable>
            )}
            {ruta ? (
              <Animated.View
                entering={APARECE}
                style={[styles.resumen, !vistaAerea && styles.centrado]}>
                <ThemedText
                  type="title"
                  maxFontSizeMultiplier={1.25}
                  accessibilityLabel={`Llegada estimada ${llegada}`}>
                  {llegada}
                </ThemedText>
                <ThemedText type="defaultBold" maxFontSizeMultiplier={1.2}>
                  {segundos > 0 ? formatearDuracion(segundos) : '0 min'} ·{' '}
                  {formatearDistancia(ruta.distanciaMetros * (1 - progreso))}
                </ThemedText>
              </Animated.View>
            ) : (
              <ThemedText type="small" themeColor="textSecondary" style={styles.resumen}>
                En moto
              </ThemedText>
            )}
            {ruta &&
              (vistaAerea ? (
                <Button compacto titulo="Reanudar" onPress={onCambiarVista} />
              ) : (
                <Pressable
                  accessibilityRole="button"
                  accessibilityLabel="Ver la ruta completa desde arriba"
                  onPress={onCambiarVista}
                  style={({ pressed }) => [
                    styles.control,
                    { borderRadius: 22, backgroundColor: c.backgroundElement },
                    pressed && styles.presionado,
                  ]}>
                  <Image
                    accessible={false}
                    style={{ width: 24, height: 24, tintColor: c.textSecondary }}
                    source={{ uri: bifurcacion }}
                  />
                </Pressable>
              ))}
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

export function DetalleRecorrido({
  compartida,
  onCompartir,
  ruta,
  destino,
  calle,
  progreso,
  avisos,
  fallo,
  onDetener,
  onContinuar,
  onAviso,
}: {
  ruta: Ruta;
  destino: string;
  calle: string;
  progreso: number;
  avisos: ReturnType<typeof avisosDelRecorrido>;
  compartida?: RutaCompartida;
  onCompartir?: () => void;
  fallo: boolean;
  onDetener: () => void;
  onContinuar: () => void;
  onAviso: (id: string) => void;
}) {
  const c = useTheme();
  const vias = [
    ...new Set(
      [calle, ...(ruta.maniobras ?? []).filter((m) => m.tipo > 6).map((m) => m.calle)].filter(
        Boolean,
      ),
    ),
  ].slice(0, 3);
  const pendientes = avisos.filter((a) => a.progreso >= progreso);
  return (
    <>
      <ScrollView
        style={{ backgroundColor: c.backgroundElement }}
        contentContainerStyle={styles.detalle}>
        <ThemedText style={styles.centro} themeColor="textSecondary">
          Destino: {destino}
        </ThemedText>
        {!!vias.length && (
          <ThemedText type="subtitle" style={styles.centro}>
            Vía {vias.join('; ')}
          </ThemedText>
        )}
        <ThemedText type="small" style={styles.centro} themeColor="textSecondary">
          {fallo
            ? 'No se pudieron actualizar los avisos'
            : pendientes.length
              ? `Avisos por delante: ${pendientes.length}`
              : 'No hay eventos en la ruta'}
        </ThemedText>
        <View
          style={{
            backgroundColor: c.border,
            height: 6,
            borderRadius: 3,
            marginHorizontal: 12,
            marginBottom: 12,
          }}>
          <View
            style={{
              width: `${progreso * 100}%`,
              backgroundColor: c.primary,
              height: 6,
              borderRadius: 3,
            }}
          />
          <View
            style={{ position: 'absolute', left: `${progreso * 100}%`, top: -8, marginLeft: -10 }}>
            <Icon nombre="enviar" color={c.primary} size={20} />
          </View>
          <View style={{ position: 'absolute', right: -11, top: -14 }}>
            <Icon nombre="origen" color={c.danger} />
          </View>
        </View>
        {pendientes.map(({ alerta, progreso: pos }) => (
          <Pressable
            key={alerta.id}
            accessibilityRole="button"
            onPress={() => onAviso(alerta.id)}
            style={{ paddingVertical: 10 }}>
            <ThemedText type="defaultBold">
              {categoriasViales[alerta.tipo].icono} {categoriasViales[alerta.tipo].nombre} ·{' '}
              {formatearDistancia((pos - progreso) * ruta.distanciaMetros)}
            </ThemedText>
          </Pressable>
        ))}
        {compartida && (
          <ThemedText type="small" style={styles.centro}>
            {compartida.paradas.map((p) => p.nombre).join(' → ')}
          </ThemedText>
        )}
        {onCompartir && (
          <Button compacto variante="secundario" titulo="Compartir ruta" onPress={onCompartir} />
        )}
        <ThemedText type="caption" themeColor="textSecondary" style={styles.centro}>
          {compartida
            ? 'Seguí la línea publicada. Las indicaciones de giro solo están disponibles en el acceso.'
            : `Ruta en moto de ${nombreDelProveedor(ruta)}, todavía en prueba. Revisá el camino antes de salir.`}
        </ThemedText>
      </ScrollView>
      <View style={styles.acciones}>
        <Pressable
          accessibilityRole="button"
          onPress={onDetener}
          style={({ pressed }) => [
            styles.accion,
            { backgroundColor: '#ca3036' },
            pressed && styles.presionado,
          ]}>
          <ThemedText type="defaultBold" style={{ color: 'white' }}>
            Detener
          </ThemedText>
        </Pressable>
        <Pressable
          accessibilityRole="button"
          onPress={onContinuar}
          style={({ pressed }) => [
            styles.accion,
            { flex: 2, backgroundColor: c.primary },
            pressed && styles.presionado,
          ]}>
          <ThemedText type="defaultBold" style={{ color: c.onPrimary }}>
            Continuar
          </ThemedText>
        </Pressable>
      </View>
    </>
  );
}

const bifurcacion = `data:image/svg+xml;base64,${btoa(
  '<svg xmlns="http://www.w3.org/2000/svg" width="48" height="48" viewBox="0 0 24 24"><path d="M12 21v-6Q12 12 9 9L3 3m0 5V3h5m4 12q0-3 3-6l6-6m-5 0h5v5" fill="none" stroke="black" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/></svg>',
)}`;

const styles = StyleSheet.create({
  detalle: { padding: 20, gap: 18 },
  acciones: { flexDirection: 'row', gap: 10, padding: 12 },
  accion: {
    minHeight: 50,
    borderRadius: 28,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 18,
  },
  centro: { textAlign: 'center' },
  centrado: { alignItems: 'center' },
  panel: {
    gap: Spacing.two,
  },
  encabezado: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 12,
    paddingLeft: 4,
    borderRadius: 26,
    boxShadow: '0 3px 10px rgba(0,0,0,0.2)',
  },
  campos: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    borderRadius: 18,
    paddingLeft: 14,
    paddingRight: 4,
  },
  lugar: {
    minHeight: 44,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    paddingVertical: 6,
  },
  presionado: { opacity: 0.55 },
  control: {
    width: 44,
    height: 44,
    alignItems: 'center',
    justifyContent: 'center',
  },
  enMoto: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.two,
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
