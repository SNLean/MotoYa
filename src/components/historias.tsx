import { useRouter } from 'expo-router';
import { useEffect, useState } from 'react';
import { AppState, Pressable, ScrollView, StyleSheet, View } from 'react-native';
import { VisorHistorias } from '@/components/visor-historias';
import { ErrorDatos } from '@/lib/datos/error';
import { Avatar } from '@/components/ui/avatar';
import { Icon } from '@/components/ui/icon';
import { ThemedText } from '@/components/themed-text';
import { useTheme } from '@/hooks/use-theme';
import { avisarError } from '@/lib/avisos';
import { borrarHistoria, cargarHistorias, DIA, type Historia } from '@/lib/historias';
import { useAppStore } from '@/store/app-store';
import type { MiPerfil } from '@/types/models';

export function Historias({ yo, revision }: { yo: MiPerfil; revision: number }) {
  const c = useTheme();
  const router = useRouter();
  const perfiles = useAppStore((s) => s.usuarios);
  const amigos = useAppStore((s) => s.amigos);
  const bloqueados = useAppStore((s) => s.bloqueados);
  const [historias, setHistorias] = useState<Historia[] | null>(null);
  const crear = () => router.push('/crear');
  const [id, setId] = useState<string | null>(null);
  const [version, recargar] = useState(0);
  const [ahora, reloj] = useState(Date.now);
  useEffect(() => {
    let activo = true;
    cargarHistorias()
      .then((h) => {
        if (activo) setHistorias(h);
      })
      .catch((e) => {
        if (activo) avisarError(e);
      });
    return () => {
      activo = false;
    };
  }, [version, revision, amigos, bloqueados]);
  useEffect(() => {
    const vence = historias?.find((h) => h.creada + DIA > ahora);
    if (!vence) return;
    const t = setTimeout(() => reloj(Date.now()), Math.max(1, vence.creada + DIA - Date.now()));
    return () => clearTimeout(t);
  }, [ahora, historias]);
  useEffect(() => {
    const sub = AppState.addEventListener('change', (estado) => {
      if (estado === 'active') {
        reloj(Date.now());
        recargar((v) => v + 1);
      } else {
        setId(null);
      }
    });
    return () => sub.remove();
  }, []);
  const visibles = (historias ?? []).filter(
    (h) =>
      h.creada + DIA > ahora &&
      (h.autor === yo.id || (amigos.includes(h.autor) && !bloqueados?.includes(h.autor))),
  );
  const autores = [...new Set([yo.id, ...visibles.map((h) => h.autor)])];
  const secuencia = id ? autores.flatMap((a) => visibles.filter((h) => h.autor === a)) : [];
  const actual = visibles.find((h) => h.ruta === id);
  async function responder(h: Historia, texto: string) {
    const store = useAppStore.getState();
    if (store.yo?.id !== yo.id) throw new ErrorDatos('Sesión no disponible.');
    const chat = await store.abrirChatDirecto(h.autor);
    if (useAppStore.getState().yo?.id !== yo.id) throw new ErrorDatos('Sesión no disponible.');
    await store.enviarMensaje(chat, texto, h.ruta);
  }
  if (!historias) return null;
  return (
    <>
      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        contentContainerStyle={styles.fila}>
        {autores.map((autor) => {
          const persona = autor === yo.id ? yo : perfiles[autor];
          if (!persona) return null;
          const grupo = visibles.filter((h) => h.autor === autor);
          const nueva = autor === yo.id ? undefined : grupo.find((h) => !h.vista);
          return (
            <View key={autor} style={styles.celda}>
              <Pressable
                accessibilityRole="button"
                accessibilityLabel={
                  autor === yo.id ? 'Tu historia' : `Historias de ${persona.nombreCompleto}`
                }
                onPress={() => (grupo.length ? setId((nueva ?? grupo[0]).ruta) : crear())}>
                <View style={[styles.anillo, { borderColor: nueva ? c.primary : c.border }]}>
                  <Avatar persona={persona} size={58} />
                </View>
              </Pressable>
              {autor === yo.id && (
                <Pressable
                  accessibilityRole="button"
                  accessibilityLabel="Agregar historia"
                  hitSlop={6}
                  onPress={crear}
                  style={[styles.mas, { backgroundColor: c.primary }]}>
                  <Icon nombre="agregar" size={18} color={c.onPrimary} />
                </Pressable>
              )}
              <ThemedText numberOfLines={1} type="caption">
                {autor === yo.id ? 'Tu historia' : persona.nombreCompleto.split(' ')[0]}
              </ThemedText>
            </View>
          );
        })}
      </ScrollView>
      {actual && (
        <VisorHistorias
          historias={secuencia}
          inicial={actual.ruta}
          yo={yo.id}
          cerrar={() => {
            setId(null);
            recargar((v) => v + 1);
          }}
          configurar={() => {
            setId(null);
            router.push('/ocultar-historias');
          }}
          responder={responder}
          alBorrar={async (h) => {
            await borrarHistoria(h);
            setId(null);
            setHistorias((prev) => prev?.filter((item) => item.ruta !== h.ruta) ?? null);
          }}
          alVer={(h) =>
            setHistorias(
              (prev) =>
                prev?.map((item) =>
                  item.ruta === h.ruta && !item.vista ? { ...item, vista: true } : item,
                ) ?? null,
            )
          }
        />
      )}
    </>
  );
}
const styles = StyleSheet.create({
  fila: { paddingVertical: 8, gap: 8 },
  celda: { width: 78, alignItems: 'center', gap: 5 },
  anillo: { borderWidth: 2, padding: 3, borderRadius: 40 },
  mas: {
    position: 'absolute',
    right: 3,
    top: 44,
    width: 25,
    height: 25,
    borderRadius: 14,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
