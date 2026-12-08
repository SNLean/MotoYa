import { StyleSheet, View } from 'react-native';

import { ThemedText } from '@/components/themed-text';
import { Avatar } from '@/components/ui/avatar';
import { Card } from '@/components/ui/card';
import { Icon } from '@/components/ui/icon';
import { Radius, Spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';
import { formatearPrecio, primerNombre, tiempoRelativo } from '@/lib/formato';
import { usePerfil } from '@/store/app-store';
import type { Pedido } from '@/types/models';

type Props = {
  pedido: Pedido;
  /** Muestra quién lo pidió (en la lista para llevar). */
  mostrarSolicitante?: boolean;
  children?: React.ReactNode;
};

export function PedidoCard({ pedido, mostrarSolicitante = false, children }: Props) {
  const c = useTheme();
  const solicitante = usePerfil(pedido.solicitanteId);
  const conductor = usePerfil(pedido.conductorId);
  const esViaje = pedido.tipo === 'viaje';

  const estado =
    pedido.estado === 'buscando'
      ? { texto: 'Buscando moto', fondo: c.accent, color: c.onAccent }
      : pedido.estado === 'aceptado'
        ? {
            texto: conductor ? `Lo lleva ${primerNombre(conductor)}` : 'Aceptado',
            fondo: c.primarySoft,
            color: c.onPrimarySoft,
          }
        : pedido.estado === 'terminado'
          ? { texto: esViaje ? 'Llegó' : 'Entregado', fondo: c.backgroundElement, color: c.text }
          : { texto: 'Cancelado', fondo: c.backgroundElement, color: c.textSecondary };

  return (
    <Card>
      <View style={styles.encabezado}>
        <View style={styles.tipo}>
          <Icon nombre={esViaje ? 'moto' : 'paquete'} color={c.primary} size={20} />
          <ThemedText type="defaultBold">{esViaje ? 'Viaje' : 'Paquete'}</ThemedText>
        </View>
        <View style={[styles.estado, { backgroundColor: estado.fondo }]}>
          <ThemedText type="caption" style={{ color: estado.color }}>
            {estado.texto}
          </ThemedText>
        </View>
      </View>

      {mostrarSolicitante && solicitante ? (
        <View style={styles.persona}>
          <Avatar persona={solicitante} size={28} />
          <ThemedText type="small">
            {solicitante.nombreCompleto} · {tiempoRelativo(pedido.creadoEn)}
          </ThemedText>
        </View>
      ) : null}

      <View style={styles.recorrido}>
        <View style={styles.punto}>
          <Icon nombre="origen" color={c.textSecondary} size={18} />
          <ThemedText type="small" style={styles.flex}>
            {pedido.origen}
          </ThemedText>
        </View>
        <View style={styles.punto}>
          <Icon nombre="destino" color={c.textSecondary} size={18} />
          <ThemedText type="small" style={styles.flex}>
            {pedido.destino}
          </ThemedText>
        </View>
      </View>

      {pedido.detalle ? (
        <ThemedText type="small" themeColor="textSecondary">
          {pedido.detalle}
        </ThemedText>
      ) : null}

      <ThemedText type="price">{formatearPrecio(pedido.precioOfrecido)}</ThemedText>

      {children}
    </Card>
  );
}

const styles = StyleSheet.create({
  flex: {
    flex: 1,
  },
  encabezado: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  tipo: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.two,
  },
  estado: {
    paddingHorizontal: Spacing.two,
    paddingVertical: Spacing.half,
    borderRadius: Radius.pill,
  },
  persona: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.two,
  },
  recorrido: {
    gap: Spacing.one,
  },
  punto: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.two,
  },
});
