import { router } from 'expo-router';
import { useRef } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import Swipeable, {
  SwipeDirection,
  type SwipeableMethods,
} from 'react-native-gesture-handler/ReanimatedSwipeable';

import { ThemedText } from '@/components/themed-text';
import { Avatar } from '@/components/ui/avatar';
import { Icon } from '@/components/ui/icon';
import { Colors, Fuentes } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';
import { formatearHora } from '@/lib/formato';
import type { Chat, PerfilPublico } from '@/types/models';

const claro = {
  ...Colors.light,
  card: '#FFFFFF',
  primary: '#086745',
  primarySoft: '#E8F4ED',
  backgroundElement: '#F2F5F2',
  border: '#E9EDEA',
};

export function useColoresLista() {
  const tema = useTheme();
  return tema === Colors.light ? claro : tema;
}

function horario(fecha: number) {
  const hoy = new Date();
  const dia = new Date(fecha);
  if (dia.toDateString() === hoy.toDateString()) return formatearHora(fecha);
  hoy.setDate(hoy.getDate() - 1);
  if (dia.toDateString() === hoy.toDateString()) return 'Ayer';
  return `${dia.getDate()}/${dia.getMonth() + 1}/${dia.getFullYear()}`;
}

type Props = {
  fila: {
    id: string;
    tipo: Chat['tipo'];
    persona?: PerfilPublico;
    titulo: string;
    texto: string;
    fecha: number;
    pendientes: number;
    archivado: boolean;
    silenciado: boolean;
  };
  archivar: () => void;
  borrar: () => void;
};

export function FilaChat({ fila, archivar, borrar }: Props) {
  const c = useColoresLista();
  const ref = useRef<SwipeableMethods>(null);
  const accion = fila.archivado ? 'Desarchivar' : 'Archivar';
  const pendiente = fila.pendientes > 0;

  function fondo(eliminar: boolean) {
    return (
      <View
        accessible={false}
        accessibilityElementsHidden
        importantForAccessibility="no-hide-descendants"
        style={[styles.fondo, { backgroundColor: eliminar ? c.danger : c.primary }]}>
        <Icon nombre={eliminar ? 'borrar' : 'archivarChat'} color={c.onPrimary} />
        <ThemedText type="smallBold" themeColor="onPrimary">
          {eliminar ? 'Borrar para mí' : accion}
        </ThemedText>
      </View>
    );
  }

  return (
    <Swipeable
      ref={ref}
      leftThreshold={76}
      rightThreshold={76}
      overshootLeft={false}
      overshootRight={false}
      renderLeftActions={() => fondo(false)}
      renderRightActions={() => fondo(true)}
      onSwipeableOpen={(direccion) => {
        ref.current?.close();
        if (direccion === SwipeDirection.RIGHT) archivar();
        else borrar();
      }}>
      <Pressable
        accessibilityRole="link"
        accessibilityActions={[
          { name: 'archivar', label: accion },
          { name: 'borrar', label: 'Borrar para mí' },
        ]}
        onAccessibilityAction={({ nativeEvent }) => {
          if (nativeEvent.actionName === 'archivar') archivar();
          if (nativeEvent.actionName === 'borrar') borrar();
        }}
        onPress={() => router.push({ pathname: '/chat/[id]', params: { id: fila.id } })}
        style={({ pressed }) => [
          styles.fila,
          { backgroundColor: pressed ? c.backgroundElement : c.card },
        ]}>
        {fila.persona ? (
          <Avatar persona={fila.persona} size={54} />
        ) : (
          <View style={[styles.avatar, { backgroundColor: c.primarySoft }]}>
            <Icon nombre={fila.tipo === 'grupo' ? 'grupo' : 'perfil'} size={24} color={c.primary} />
          </View>
        )}
        <View style={[styles.cuerpo, { borderColor: c.border }]}>
          <View style={styles.linea}>
            <ThemedText numberOfLines={1} style={[styles.nombre, pendiente && styles.negrita]}>
              {fila.titulo}
            </ThemedText>
            {fila.silenciado && (
              <View accessible accessibilityLabel="Silenciado">
                <Icon nombre="silenciado" size={15} color={c.textSecondary} />
              </View>
            )}
            {fila.fecha > 0 && (
              <ThemedText
                type="caption"
                style={
                  pendiente
                    ? { color: c.primary, fontFamily: Fuentes.semibold }
                    : { color: c.textSecondary }
                }>
                {horario(fila.fecha)}
              </ThemedText>
            )}
          </View>
          <View style={styles.linea}>
            <ThemedText
              type="small"
              numberOfLines={1}
              themeColor={pendiente ? 'text' : 'textSecondary'}
              style={[styles.texto, pendiente && styles.pendiente]}>
              {fila.texto}
            </ThemedText>
            {pendiente && (
              <ThemedText
                accessibilityLabel={`${fila.pendientes} sin leer`}
                style={[styles.badge, { color: c.onPrimary, backgroundColor: c.primary }]}>
                {fila.pendientes}
              </ThemedText>
            )}
          </View>
        </View>
      </Pressable>
    </Swipeable>
  );
}

const styles = StyleSheet.create({
  fondo: { width: 134, justifyContent: 'center', alignItems: 'center', gap: 5 },
  fila: { flexDirection: 'row', alignItems: 'center', gap: 13, paddingHorizontal: 18 },
  avatar: {
    width: 54,
    height: 54,
    borderRadius: 27,
    alignItems: 'center',
    justifyContent: 'center',
  },
  cuerpo: { flex: 1, gap: 7, paddingVertical: 19, borderBottomWidth: StyleSheet.hairlineWidth },
  linea: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  nombre: {
    flex: 1,
    fontFamily: Fuentes.semibold,
    fontSize: 16.5,
    letterSpacing: -0.32,
    lineHeight: 21,
  },
  negrita: { fontFamily: Fuentes.bold },
  texto: { flex: 1, fontSize: 14, lineHeight: 20 },
  pendiente: { fontFamily: Fuentes.semibold },
  badge: {
    overflow: 'hidden',
    minWidth: 20,
    borderRadius: 12,
    paddingHorizontal: 5,
    textAlign: 'center',
    fontFamily: Fuentes.bold,
    fontSize: 11,
    lineHeight: 20,
  },
});
