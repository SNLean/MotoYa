import { useRouter } from 'expo-router';
import { useState } from 'react';

import { FormScreen } from '@/components/form-screen';
import { formularioAMoto, motoAFormulario } from '@/components/moto-form';
import { PreguntaMoto } from '@/components/pregunta-moto';
import { ThemedText } from '@/components/themed-text';
import { Button } from '@/components/ui/button';
import { ErrorCuenta, guardarMoto } from '@/lib/cuenta';
import {
  hayErrores,
  quitarErroresEditados,
  validarMoto,
  type Errores,
  type MotoForm,
} from '@/lib/validacion';
import { useAppStore } from '@/store/app-store';

export default function EditarMotoScreen() {
  const router = useRouter();
  const motoActual = useAppStore((s) => s.yo?.moto ?? null);
  const [tieneMoto, setTieneMoto] = useState(motoActual !== null);
  const [moto, setMoto] = useState<MotoForm>(() => motoAFormulario(motoActual));
  const [errores, setErrores] = useState<Errores<keyof MotoForm>>({});
  const [guardando, setGuardando] = useState(false);
  const [errorGuardar, setErrorGuardar] = useState<string | null>(null);

  const cambiarMoto = (nueva: MotoForm) => {
    setErrores(quitarErroresEditados(errores, moto, nueva));
    setMoto(nueva);
  };

  const guardar = async () => {
    if (tieneMoto) {
      const nuevos = validarMoto(moto);
      setErrores(nuevos);
      if (hayErrores(nuevos)) return;
    }
    setErrorGuardar(null);
    setGuardando(true);
    try {
      await guardarMoto(tieneMoto ? formularioAMoto(moto) : null);
      router.back();
    } catch (e) {
      setErrorGuardar(e instanceof ErrorCuenta ? e.message : 'Algo salió mal. Probá de nuevo.');
      setGuardando(false);
    }
  };

  return (
    <FormScreen pie={<Button titulo="Guardar" onPress={guardar} cargando={guardando} />}>
      <PreguntaMoto
        tieneMoto={tieneMoto}
        onTieneMoto={setTieneMoto}
        moto={moto}
        errores={errores}
        onCambiarMoto={cambiarMoto}
      />
      {errorGuardar ? (
        <ThemedText themeColor="danger" accessibilityLiveRegion="polite">
          {errorGuardar}
        </ThemedText>
      ) : null}
    </FormScreen>
  );
}
