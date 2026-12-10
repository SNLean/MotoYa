import { useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { AceptarTerminos } from '@/components/aceptar-terminos';
import { FormScreen } from '@/components/form-screen';
import { formularioAMoto, MOTO_VACIA } from '@/components/moto-form';
import { PreguntaMoto } from '@/components/pregunta-moto';
import { ThemedText } from '@/components/themed-text';
import { Button } from '@/components/ui/button';
import { TextField } from '@/components/ui/text-field';
import { Spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';
import { cerrarSesion, ErrorCuenta } from '@/lib/cuenta';
import { completarPerfil, useSesion } from '@/lib/sesion';
import { aceptarTerminos, validarAceptacion } from '@/lib/terminos';
import {
  hayErrores,
  normalizarDni,
  normalizarNombreCompleto,
  normalizarTelefono,
  quitarErroresEditados,
  validarDatosPersonales,
  validarMoto,
  validarTieneMoto,
  type DatosPersonalesForm,
  type Errores,
  type MotoForm,
} from '@/lib/validacion';

/**
 * Se muestra cuando hay cuenta pero falta el perfil: por ejemplo, la primera
 * vez que alguien entra con Google, o si el DNI del registro ya estaba usado.
 */
export default function CompletarPerfilScreen() {
  const c = useTheme();
  const estado = useSesion((s) => s.estado);
  const sugerencia = estado.tipo === 'completar-perfil' ? estado : null;

  const [datos, setDatos] = useState<DatosPersonalesForm>({
    nombreCompleto: sugerencia?.nombreSugerido ?? '',
    dni: '',
    telefono: '',
  });
  const [erroresDatos, setErroresDatos] = useState<Errores<keyof DatosPersonalesForm>>({});
  const [tieneMoto, setTieneMoto] = useState<boolean | null>(null);
  const [errorTieneMoto, setErrorTieneMoto] = useState<string | undefined>();
  const [moto, setMoto] = useState<MotoForm>(MOTO_VACIA);
  const [erroresMoto, setErroresMoto] = useState<Errores<keyof MotoForm>>({});
  const [aceptaTerminos, setAceptaTerminos] = useState(false);
  const [errorTerminos, setErrorTerminos] = useState<string | undefined>();
  const [enviando, setEnviando] = useState(false);
  const [errorEnvio, setErrorEnvio] = useState<string | null>(sugerencia?.error ?? null);

  const cambiarDatos = (nuevos: DatosPersonalesForm) => {
    setErroresDatos(quitarErroresEditados(erroresDatos, datos, nuevos));
    setDatos(nuevos);
  };

  const cambiarMoto = (nueva: MotoForm) => {
    setErroresMoto(quitarErroresEditados(erroresMoto, moto, nueva));
    setMoto(nueva);
  };

  const elegirTieneMoto = (valor: boolean) => {
    setErrorTieneMoto(undefined);
    setTieneMoto(valor);
  };

  const cambiarAceptacion = (valor: boolean) => {
    setErrorTerminos(undefined);
    setAceptaTerminos(valor);
  };

  const guardar = async () => {
    const nuevosDatos = validarDatosPersonales(datos);
    const sinRespuesta = validarTieneMoto(tieneMoto) ?? undefined;
    const nuevosMoto = tieneMoto ? validarMoto(moto) : {};
    setErroresDatos(nuevosDatos);
    setErrorTieneMoto(sinRespuesta);
    setErroresMoto(nuevosMoto);
    const sinAceptar = validarAceptacion(aceptaTerminos) ?? undefined;
    setErrorTerminos(sinAceptar);
    setErrorEnvio(null);
    if (hayErrores(nuevosDatos) || sinRespuesta || hayErrores(nuevosMoto) || sinAceptar) return;
    setEnviando(true);
    try {
      await completarPerfil({
        nombreCompleto: normalizarNombreCompleto(datos.nombreCompleto),
        dni: normalizarDni(datos.dni),
        telefono: normalizarTelefono(datos.telefono),
        moto: tieneMoto ? formularioAMoto(moto) : null,
        terminos: aceptarTerminos(),
      });
    } catch (e) {
      setErrorEnvio(e instanceof ErrorCuenta ? e.message : 'Algo salió mal. Probá de nuevo.');
      setEnviando(false);
    }
  };

  const pie = (
    <View style={styles.pie}>
      {errorEnvio ? (
        <ThemedText themeColor="danger" accessibilityLiveRegion="polite">
          {errorEnvio}
        </ThemedText>
      ) : null}
      <Button titulo="Guardar y entrar" onPress={guardar} cargando={enviando} />
      <Button titulo="Usar otra cuenta" variante="texto" onPress={() => void cerrarSesion()} />
    </View>
  );

  return (
    <SafeAreaView style={[styles.flex, { backgroundColor: c.background }]} edges={['top']}>
      <FormScreen pie={pie}>
        <ThemedText type="title" accessibilityRole="header">
          Completá tu perfil
        </ThemedText>
        <ThemedText themeColor="textSecondary">
          {sugerencia?.email ? `Entraste como ${sugerencia.email}. ` : ''}
          Nos faltan unos datos para terminar de crear tu cuenta.
        </ThemedText>
        <TextField
          etiqueta="Nombre completo"
          placeholder="Ej.: Lucía Fernández"
          value={datos.nombreCompleto}
          onChangeText={(nombreCompleto) => cambiarDatos({ ...datos, nombreCompleto })}
          error={erroresDatos.nombreCompleto}
          autoCapitalize="words"
          autoComplete="name"
          textContentType="name"
        />
        <TextField
          etiqueta="DNI"
          placeholder="Solo números"
          value={datos.dni}
          onChangeText={(dni) => cambiarDatos({ ...datos, dni })}
          error={erroresDatos.dni}
          ayuda="Tu DNI no se muestra en tu perfil público."
          keyboardType="number-pad"
          maxLength={10}
        />
        <TextField
          etiqueta="Teléfono"
          placeholder="Ej.: 11 2345 6789"
          value={datos.telefono}
          onChangeText={(telefono) => cambiarDatos({ ...datos, telefono })}
          error={erroresDatos.telefono}
          ayuda="Con código de área, sin 0 ni 15. No se muestra en tu perfil público."
          keyboardType="phone-pad"
          autoComplete="tel"
          textContentType="telephoneNumber"
          maxLength={20}
        />
        <PreguntaMoto
          tieneMoto={tieneMoto}
          onTieneMoto={elegirTieneMoto}
          error={errorTieneMoto}
          moto={moto}
          errores={erroresMoto}
          onCambiarMoto={cambiarMoto}
        />
        <AceptarTerminos
          aceptada={aceptaTerminos}
          onCambiar={cambiarAceptacion}
          error={errorTerminos}
        />
      </FormScreen>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  flex: {
    flex: 1,
  },
  pie: {
    gap: Spacing.two,
  },
});
