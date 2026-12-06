import { Pressable, StyleSheet, Text, View } from 'react-native';

import { Fuentes, Radius, Spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';

type Opcion<T extends string> = { valor: T; etiqueta: string; contador?: number };

type Props<T extends string> = {
  opciones: Opcion<T>[];
  valor: T;
  onCambiar: (valor: T) => void;
};

export function SegmentedControl<T extends string>({ opciones, valor, onCambiar }: Props<T>) {
  const c = useTheme();

  return (
    <View
      accessibilityRole="tablist"
      style={[styles.contenedor, { backgroundColor: c.backgroundElement }]}>
      {opciones.map((opcion) => {
        const activo = opcion.valor === valor;
        return (
          <Pressable
            key={opcion.valor}
            accessibilityRole="tab"
            accessibilityState={{ selected: activo }}
            onPress={() => onCambiar(opcion.valor)}
            style={[styles.opcion, activo && { backgroundColor: c.card }]}>
            <Text style={[styles.texto, { color: activo ? c.text : c.textSecondary }]}>
              {opcion.etiqueta}
              {opcion.contador ? ` (${opcion.contador})` : ''}
            </Text>
          </Pressable>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  contenedor: {
    flexDirection: 'row',
    padding: Spacing.half,
    borderRadius: Radius.medium,
  },
  opcion: {
    flex: 1,
    minHeight: 36,
    borderRadius: Radius.medium - 2,
    alignItems: 'center',
    justifyContent: 'center',
  },
  texto: {
    fontFamily: Fuentes.semibold,
    fontSize: 14,
  },
});
