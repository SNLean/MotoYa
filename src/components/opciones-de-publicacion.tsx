import { useState } from 'react';
import { Pressable, StyleSheet } from 'react-native';

import { ThemedText } from '@/components/themed-text';
import { Button } from '@/components/ui/button';
import { Confirmacion } from '@/components/ui/confirmacion';
import { PanelInferior } from '@/components/ui/panel-inferior';
import { useTheme } from '@/hooks/use-theme';
import { avisarError } from '@/lib/avisos';
import { reportarPublicacion } from '@/lib/datos/publicaciones';
import { useAppStore } from '@/store/app-store';
import type { Publicacion } from '@/types/models';

type Accion = 'Reportar' | 'Bloquear' | 'Eliminar';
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
  alOcultarAnuncio,
}: {
  publicacion: Publicacion;
  cerrar: () => void;
  alRetirar: () => void;
  alOcultarAnuncio?: () => void;
}) {
  const c = useTheme();
  const yo = useAppStore((s) => s.yo?.id);
  const guardados = useAppStore((s) => s.guardados);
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
  if (accion === 'Eliminar') {
    return (
      <Confirmacion
        visible
        titulo="¿Borrar esta publicación?"
        mensaje={mensajes.Eliminar}
        confirmar="Borrar"
        cargando={enviando}
        onConfirmar={confirmar}
        onCancelar={salir}
      />
    );
  }
  return (
    <PanelInferior cerrar={salir}>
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
        <>
          {alOcultarAnuncio && (
            <Button
              titulo="Ocultar esta publicidad"
              variante="texto"
              deshabilitado={enviando}
              onPress={() => {
                cerrar();
                alOcultarAnuncio();
              }}
            />
          )}
          {guardados != null && (
            <Pressable
              accessibilityRole="button"
              disabled={enviando}
              style={[styles.opcion, { borderBottomColor: c.border }]}
              onPress={async () => {
                setEnviando(true);
                try {
                  await useAppStore
                    .getState()
                    .marcarGuardado(publicacion.id, !guardados.includes(publicacion.id));
                  cerrar();
                } catch (error) {
                  avisarError(error);
                } finally {
                  setEnviando(false);
                }
              }}>
              <ThemedText type="defaultBold">
                {guardados.includes(publicacion.id) ? 'Quitar de guardados' : 'Guardar'}
              </ThemedText>
            </Pressable>
          )}
          {opciones.map((opcion) => (
            <Pressable
              key={opcion}
              disabled={enviando}
              accessibilityRole="button"
              onPress={() => elegir(opcion)}
              style={[styles.opcion, { borderBottomColor: c.border }]}>
              <ThemedText type="defaultBold" themeColor={opcion === 'Reportar' ? 'text' : 'danger'}>
                {opcion}
              </ThemedText>
            </Pressable>
          ))}
        </>
      )}
      {!reportada && (
        <Button titulo="Cancelar" variante="secundario" deshabilitado={enviando} onPress={salir} />
      )}
    </PanelInferior>
  );
}

const styles = StyleSheet.create({
  opcion: { minHeight: 48, justifyContent: 'center', borderBottomWidth: StyleSheet.hairlineWidth },
});
