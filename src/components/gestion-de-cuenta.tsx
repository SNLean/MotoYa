import { useEffect, useState } from 'react';
import { ScrollView } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { FormScreen } from '@/components/form-screen';
import { ThemedText } from '@/components/themed-text';
import { Button } from '@/components/ui/button';
import { PanelInferior } from '@/components/ui/panel-inferior';
import { TextField } from '@/components/ui/text-field';
import { Spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';
import { ErrorDelCodigo, LARGO_DEL_CODIGO, normalizarCodigo } from '@/lib/codigo-de-ingreso';
import { type AccionDeCuenta, gestionarCuenta } from '@/lib/gestion-de-cuenta';
import { salirDeCuentaInactiva } from '@/lib/sesion';

type Props = { email: string } & (
  { limite: number; cancelar?: never } | { limite?: never; cancelar: () => void }
);

const titulos = {
  recuperar: 'Recuperar cuenta',
  desactivar: 'Desactivar cuenta',
  eliminar: 'Eliminar definitivamente',
};

export function GestionDeCuenta({ email, limite, cancelar }: Props) {
  const c = useTheme();
  const [accion, elegir] = useState<AccionDeCuenta | null>(null);
  const [codigo, escribir] = useState('');
  const [error, avisar] = useState('');
  const [pendiente, esperar] = useState<AccionDeCuenta | 'confirmar' | null>(null);
  const ocupado = pendiente !== null;
  const [ahora, actualizar] = useState(Date.now);
  useEffect(() => {
    if (limite === undefined) return;
    const reloj = setInterval(() => actualizar(Date.now()), 60_000);
    return () => clearInterval(reloj);
  }, [limite]);
  const dias = limite === undefined ? null : Math.ceil((limite - ahora) / 86_400_000);

  function salir() {
    if (ocupado) return;
    if (cancelar) cancelar();
    else void salirDeCuentaInactiva();
  }

  async function solicitar(opcion: AccionDeCuenta, confirmar = false) {
    if (ocupado) return;
    if (confirmar && codigo.length !== LARGO_DEL_CODIGO) {
      avisar('El código tiene 6 cifras.');
      return;
    }
    esperar(confirmar ? 'confirmar' : opcion);
    avisar('');
    try {
      await gestionarCuenta(opcion, email, confirmar ? codigo : undefined);
      if (!confirmar) {
        elegir(opcion);
        escribir('');
      } else {
        // También al recuperar se revocan todas las sesiones, incluida esta.
        await salirDeCuentaInactiva();
      }
    } catch (e) {
      avisar(e instanceof ErrorDelCodigo ? e.message : 'Algo salió mal. Probá de nuevo.');
    } finally {
      esperar(null);
    }
  }

  function pedir(opcion: AccionDeCuenta) {
    return (
      <Button
        titulo={titulos[opcion]}
        variante={opcion === 'eliminar' ? 'peligro' : 'primario'}
        cargando={pendiente === opcion}
        deshabilitado={ocupado}
        onPress={() => solicitar(opcion)}
      />
    );
  }

  const contenido = (
    <>
      <ThemedText type="subtitle" accessibilityRole="header">
        {accion
          ? titulos[accion]
          : dias === null
            ? 'Eliminar cuenta'
            : 'Tu cuenta está desactivada'}
      </ThemedText>
      {dias !== null && dias <= 0 ? (
        <ThemedText>El plazo para recuperar tu cuenta terminó.</ThemedText>
      ) : accion ? (
        <>
          <ThemedText accessibilityLiveRegion="polite">
            Te mandamos un código de 6 cifras a {email}. Vence en 10 minutos y solo sirve para{' '}
            {accion} tu cuenta.
          </ThemedText>
          {accion === 'eliminar' && (
            <ThemedText themeColor="danger">
              Al confirmar, perdés tu cuenta para siempre.
            </ThemedText>
          )}
          <TextField
            etiqueta="Código del mail"
            keyboardType="number-pad"
            autoComplete="one-time-code"
            textContentType="oneTimeCode"
            editable={!ocupado}
            value={codigo}
            onChangeText={(texto) => {
              escribir(normalizarCodigo(texto));
              avisar('');
            }}
          />
          <Button
            titulo={titulos[accion]}
            variante={accion === 'eliminar' ? 'peligro' : 'primario'}
            cargando={pendiente === 'confirmar'}
            deshabilitado={ocupado}
            onPress={() => solicitar(accion, true)}
          />
          <Button
            titulo="Mandar otro código"
            variante="secundario"
            cargando={pendiente === accion}
            deshabilitado={ocupado}
            onPress={() => solicitar(accion)}
          />
        </>
      ) : dias !== null ? (
        <>
          <ThemedText>
            {dias === 1 ? 'Te queda 1 día' : `Te quedan ${dias} días`} para recuperarla. Después se
            elimina definitivamente. Al confirmar el código, volvé a iniciar sesión.
          </ThemedText>
          {pedir('recuperar')}
          {pedir('eliminar')}
        </>
      ) : (
        <>
          <ThemedText>
            Para confirmar cualquiera de estas opciones, te mandamos un código al mail.
          </ThemedText>
          <ThemedText>
            Si la desactivás, cerramos todas tus sesiones y ocultamos tu perfil y publicaciones. Tus
            mensajes siguen en los chats. Tenés 360 días para recuperarla antes de que se elimine.
          </ThemedText>
          {pedir('desactivar')}
          <ThemedText themeColor="danger">
            Si la eliminás ahora, perdés tu cuenta y tus datos sin posibilidad de recuperarlos.
          </ThemedText>
          {pedir('eliminar')}
        </>
      )}
      {error && (
        <ThemedText themeColor="danger" accessibilityRole="alert">
          {error}
        </ThemedText>
      )}
      <Button titulo="Cancelar" variante="texto" deshabilitado={ocupado} onPress={salir} />
    </>
  );

  return cancelar ? (
    <PanelInferior cerrar={salir}>
      <ScrollView
        keyboardShouldPersistTaps="handled"
        contentContainerStyle={{ gap: Spacing.three }}>
        {contenido}
      </ScrollView>
    </PanelInferior>
  ) : (
    <SafeAreaView style={{ flex: 1, backgroundColor: c.background }}>
      <FormScreen>{contenido}</FormScreen>
    </SafeAreaView>
  );
}
