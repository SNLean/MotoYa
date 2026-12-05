import { useRouter } from 'expo-router';
import { useState } from 'react';
import { StyleSheet, View } from 'react-native';

import { FormScreen } from '@/components/form-screen';
import { formularioAMoto, motoAFormulario, MotoFormFields } from '@/components/moto-form';
import { ThemedText } from '@/components/themed-text';
import { Button } from '@/components/ui/button';
import { Chip } from '@/components/ui/chip';
import { Spacing } from '@/constants/theme';
import { hayErrores, validarMoto, type Errores, type MotoForm } from '@/lib/validacion';
import { useAppStore } from '@/store/app-store';

export default function EditarMotoScreen() {
  const router = useRouter();
  const motoActual = useAppStore((s) => s.yo?.moto ?? null);
  const actualizarMoto = useAppStore((s) => s.actualizarMoto);
  const [tieneMoto, setTieneMoto] = useState(motoActual !== null);
  const [moto, setMoto] = useState<MotoForm>(() => motoAFormulario(motoActual));
  const [errores, setErrores] = useState<Errores<keyof MotoForm>>({});

  const guardar = () => {
    if (tieneMoto) {
      const nuevos = validarMoto(moto);
      setErrores(nuevos);
      if (hayErrores(nuevos)) return;
    }
    actualizarMoto(tieneMoto ? formularioAMoto(moto) : null);
    router.back();
  };

  return (
    <FormScreen pie={<Button titulo="Guardar" onPress={guardar} />}>
      <ThemedText type="subtitle">¿Tenés moto?</ThemedText>
      <View style={styles.opciones}>
        <Chip
          texto="Sí, tengo"
          icono="moto"
          seleccionado={tieneMoto}
          onPress={() => setTieneMoto(true)}
        />
        <Chip texto="Todavía no" seleccionado={!tieneMoto} onPress={() => setTieneMoto(false)} />
      </View>
      {tieneMoto ? <MotoFormFields valor={moto} errores={errores} onCambiar={setMoto} /> : null}
    </FormScreen>
  );
}

const styles = StyleSheet.create({
  opciones: {
    flexDirection: 'row',
    gap: Spacing.two,
  },
});
