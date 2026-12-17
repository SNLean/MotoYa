import { useEffect, useState, type ReactNode } from 'react';
import { ActivityIndicator, AppState } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { AceptarTerminos } from '@/components/aceptar-terminos';
import { FormScreen } from '@/components/form-screen';
import { ThemedText } from '@/components/themed-text';
import { Button } from '@/components/ui/button';
import { TextField } from '@/components/ui/text-field';
import { useTheme } from '@/hooks/use-theme';
import { cerrarSesion, ErrorCuenta } from '@/lib/cuenta';
import { formatoNacimiento, validarNacimiento } from '@/lib/nacimiento';
import { consultarPrivacidad, guardarPrivacidad, type Pendientes } from '@/lib/privacidad';
import { supabaseConfigurado } from '@/lib/supabase';
import { validarAceptacion } from '@/lib/terminos';
import { useAppStore } from '@/store/app-store';

export function CampoNacimiento({
  fecha,
  cambiar,
  error,
}: {
  fecha: string;
  cambiar: (fecha: string) => void;
  error?: string;
}) {
  return (
    <TextField
      etiqueta="Fecha de nacimiento"
      placeholder="DD/MM/AAAA"
      ayuda="Es privada. Tenés que tener 18 años o más para usar MotoYa."
      value={fecha}
      onChangeText={(texto) => cambiar(formatoNacimiento(texto))}
      keyboardType="number-pad"
      error={error}
    />
  );
}

export function usePrivacidad() {
  const [pendientes, setPendientes] = useState<Pendientes>();
  const [error, setError] = useState<string>();
  const [intento, setIntento] = useState(0);
  const [fecha, setFecha] = useState('');
  const [acepta, setAcepta] = useState(false);
  const [validar, setValidar] = useState(false);
  const recargar = (enSegundoPlano = false) => {
    setError(undefined);
    if (!enSegundoPlano) setPendientes(undefined);
    setAcepta(false);
    setFecha('');
    setValidar(false);
    setIntento((i) => i + 1);
  };
  useEffect(() => {
    let vigente = true;
    consultarPrivacidad()
      .then((datos) => {
        if (vigente) setPendientes(datos);
      })
      .catch((e) => {
        if (vigente) {
          setPendientes(undefined);
          setError(e instanceof ErrorCuenta ? e.message : 'No pudimos verificar tus datos.');
        }
      });
    return () => {
      vigente = false;
    };
  }, [intento]);
  const errorFecha = pendientes?.fecha ? validarNacimiento(fecha) : undefined;
  const errorAceptacion = pendientes?.aceptar ? validarAceptacion(acepta) : null;
  const campos = (
    <>
      {error ? (
        <>
          <ThemedText themeColor="danger">{error}</ThemedText>
          <Button titulo="Reintentar" onPress={() => recargar()} />
        </>
      ) : !pendientes ? (
        <ActivityIndicator accessibilityLabel="Verificando tus datos" />
      ) : null}
      {pendientes?.fecha && (
        <CampoNacimiento
          fecha={fecha}
          cambiar={setFecha}
          error={validar ? errorFecha : undefined}
        />
      )}
      {pendientes?.aceptar && (
        <AceptarTerminos
          aceptada={acepta}
          onCambiar={setAcepta}
          error={validar ? (errorAceptacion ?? undefined) : undefined}
        />
      )}
    </>
  );
  return {
    campos,
    recargar,
    pendientes,
    validar: () => {
      setValidar(true);
      return !!pendientes && !errorFecha && !errorAceptacion;
    },
    guardar: async () => {
      if (!pendientes || errorFecha || errorAceptacion) throw new ErrorCuenta('Revisá tus datos.');
      await guardarPrivacidad(pendientes, fecha);
    },
  };
}

export function ControlDePrivacidad({ children }: { children: ReactNode }) {
  const id = useAppStore((s) => s.yo?.id);
  if (!supabaseConfigurado) return children;
  return id ? <Control key={id}>{children}</Control> : null;
}

function Control({ children }: { children: ReactNode }) {
  const c = useTheme();
  const { pendientes, campos, validar, guardar, recargar } = usePrivacidad();
  const [enviando, setEnviando] = useState(false);
  const [error, setError] = useState<string>();
  const listo = pendientes && !pendientes.fecha && !pendientes.aceptar;
  useEffect(() => {
    if (!listo) return;
    const escucha = AppState.addEventListener('change', (estado) => {
      if (estado === 'active') recargar(true);
    });
    return () => escucha.remove();
  }, [listo, recargar]);
  if (listo) return children;
  const continuar = async () => {
    if (!validar()) return;
    setEnviando(true);
    setError(undefined);
    try {
      await guardar();
      recargar();
    } catch (e) {
      setError(e instanceof ErrorCuenta ? e.message : 'Probá de nuevo.');
    } finally {
      setEnviando(false);
    }
  };
  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: c.background }}>
      <FormScreen>
        <ThemedText type="title" accessibilityRole="header">
          Privacidad
        </ThemedText>
        {campos}
        {error && (
          <ThemedText themeColor="danger" accessibilityLiveRegion="polite">
            {error}
          </ThemedText>
        )}
        {pendientes && <Button titulo="Continuar" cargando={enviando} onPress={continuar} />}
        <Button titulo="Cerrar sesión" variante="texto" onPress={() => void cerrarSesion()} />
      </FormScreen>
    </SafeAreaView>
  );
}
