import { StyleSheet, View } from 'react-native';

import { MotoFormFields } from '@/components/moto-form';
import { ThemedText } from '@/components/themed-text';
import { Chip } from '@/components/ui/chip';
import { Spacing } from '@/constants/theme';
import type { Errores, MotoForm } from '@/lib/validacion';

type Props = {
  tieneMoto: boolean | null;
  onTieneMoto: (valor: boolean) => void;
  moto: MotoForm;
  errores: Errores<keyof MotoForm>;
  onCambiarMoto: (valor: MotoForm) => void;
};

/** "¿Tenés moto?" con Sí / No y, si tiene, patente, marca, modelo y año. */
export function PreguntaMoto({ tieneMoto, onTieneMoto, moto, errores, onCambiarMoto }: Props) {
  return (
    <>
      <ThemedText type="subtitle">¿Tenés moto?</ThemedText>
      <View style={styles.opciones}>
        <Chip
          texto="Sí, tengo"
          icono="moto"
          seleccionado={tieneMoto === true}
          onPress={() => onTieneMoto(true)}
        />
        <Chip
          texto="No, todavía no"
          seleccionado={tieneMoto === false}
          onPress={() => onTieneMoto(false)}
        />
      </View>
      {tieneMoto ? (
        <MotoFormFields valor={moto} errores={errores} onCambiar={onCambiarMoto} />
      ) : null}
      {tieneMoto === false ? (
        <ThemedText themeColor="textSecondary">
          ¡No hay problema! Podés usar toda la comunidad, el marketplace y pedir viajes. Si más
          adelante tenés moto, la sumás desde tu perfil.
        </ThemedText>
      ) : null}
    </>
  );
}

const styles = StyleSheet.create({
  opciones: {
    flexDirection: 'row',
    gap: Spacing.two,
  },
});
