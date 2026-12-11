import { useState } from 'react';
import { Modal, Pressable, StyleSheet, View } from 'react-native';
import Animated, { FadeIn } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { ThemedText } from '@/components/themed-text';
import { Button } from '@/components/ui/button';
import { APARECE } from '@/constants/movimiento';
import { MaxContentWidth, Radius, Spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';
import { avisarError } from '@/lib/avisos';
import { reportarPublicacion } from '@/lib/datos/publicaciones';
import { useAppStore } from '@/store/app-store';
import type { Publicacion } from '@/types/models';

type Accion = 'Reportar' | 'Bloquear' | 'Eliminar';
const APARECE_FONDO = FadeIn.duration(150);
const mensajes: Record<Accion, string> = {
  Reportar:
    'El equipo de moderación podrá revisar esta publicación. El autor no verá quién la reportó.',
  Bloquear: 'No podrán ver sus publicaciones ni enviarse mensajes directos.',
  Eliminar: 'Se eliminará del muro. No se puede deshacer.',
};

export function OpcionesDePublicacion({
  publicacion,
  cerrar,
  alRetirar,
}: {
  publicacion: Publicacion;
  cerrar: () => void;
  alRetirar: () => void;
}) {
  const c = useTheme();
  const inset = useSafeAreaInsets();
  const yo = useAppStore((s) => s.yo?.id);
  const [accion, elegir] = useState<Accion | null>(null);
  const [enviando, setEnviando] = useState(false);
  const [reportada, setReportada] = useState(false);
  const opciones: Accion[] = yo === publicacion.autorId ? ['Eliminar'] : ['Reportar', 'Bloquear'];
  const salir = () => {
    if (!enviando) cerrar();
  };
  async function confirmar() {
    if (!accion || !yo || enviando) return;
    setEnviando(true);
    try {
      if (accion === 'Reportar') {
        await reportarPublicacion(publicacion.id, yo);
        setReportada(true);
      } else {
        const store = useAppStore.getState();
        if (accion === 'Eliminar') await store.eliminarPublicacion(publicacion.id);
        else await store.bloquearPersona(publicacion.autorId);
        cerrar();
        alRetirar();
      }
    } catch (error) {
      avisarError(error);
    } finally {
      setEnviando(false);
    }
  }
  return (
    <Modal transparent visible animationType="none" onRequestClose={salir}>
      <View style={styles.fondo}>
        <Animated.View entering={APARECE_FONDO} pointerEvents="none" style={styles.velo} />
        <Pressable style={StyleSheet.absoluteFill} accessible={false} onPress={salir} />
        <Animated.View
          entering={APARECE}
          accessibilityViewIsModal
          onAccessibilityEscape={salir}
          style={[
            styles.panel,
            { backgroundColor: c.card, paddingBottom: Math.max(inset.bottom, Spacing.three) },
          ]}>
          <ThemedText type="subtitle" accessibilityRole="header">
            {reportada
              ? 'Reporte recibido'
              : accion
                ? `¿${accion} ${accion === 'Bloquear' ? 'esta cuenta' : 'esta publicación'}?`
                : 'Opciones de la publicación'}
          </ThemedText>
          {reportada ? (
            <Button titulo="Cerrar" onPress={cerrar} />
          ) : accion ? (
            <>
              <ThemedText>{mensajes[accion]}</ThemedText>
              <Button titulo={accion} cargando={enviando} onPress={confirmar} />
            </>
          ) : (
            opciones.map((opcion) => (
              <Pressable
                key={opcion}
                accessibilityRole="button"
                onPress={() => elegir(opcion)}
                style={[styles.opcion, { borderBottomColor: c.border }]}>
                <ThemedText
                  type="defaultBold"
                  themeColor={opcion === 'Reportar' ? 'text' : 'danger'}>
                  {opcion}
                </ThemedText>
              </Pressable>
            ))
          )}
          {!reportada && (
            <Button
              titulo="Cancelar"
              variante="secundario"
              deshabilitado={enviando}
              onPress={salir}
            />
          )}
        </Animated.View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  fondo: {
    flex: 1,
    justifyContent: 'flex-end',
    alignItems: 'center',
  },
  velo: { ...StyleSheet.absoluteFill, backgroundColor: 'rgba(0,0,0,0.5)' },
  panel: {
    width: '100%',
    maxWidth: MaxContentWidth,
    borderTopLeftRadius: Radius.large,
    borderTopRightRadius: Radius.large,
    padding: Spacing.four,
    gap: Spacing.two,
  },
  opcion: { minHeight: 48, justifyContent: 'center', borderBottomWidth: StyleSheet.hairlineWidth },
});
