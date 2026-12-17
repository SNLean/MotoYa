import * as Location from 'expo-location';
import { type ReactNode, useEffect, useRef, useState } from 'react';
import {
  ActivityIndicator,
  Modal,
  Pressable,
  ScrollView,
  StyleSheet,
  View,
  useWindowDimensions,
} from 'react-native';
import Animated from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { SUBE_PANEL_VIAL } from '@/constants/movimiento';
import { Velocimetro } from '@/components/mapa/hoja-del-mapa';
import { IconoVial } from '@/components/mapa/icono-vial';
import { ThemedText } from '@/components/themed-text';
import { Button } from '@/components/ui/button';
import { Icon } from '@/components/ui/icon';
import { useTheme } from '@/hooks/use-theme';
import { categoriasViales, type TipoAlerta, type AlertaVial } from '@/lib/alertas-viales';
import { calleDelAviso } from '@/lib/calle-del-aviso';
import { RADIO_CALLE } from '@/lib/calle-cercana';
import type { Coordenada } from '@/lib/paradas';
import { tiempoRelativo } from '@/lib/formato';
import { supabase } from '@/lib/supabase';
import { useAppStore } from '@/store/app-store';

type Props = { cerrar: () => void; actualizar: () => void; velocidad?: number | null };

function PanelVial({
  cerrar,
  velocidad,
  children,
}: {
  cerrar: () => void;
  velocidad?: number | null;
  children: ReactNode;
}) {
  const c = useTheme();
  const { height } = useWindowDimensions();
  const inset = useSafeAreaInsets();
  return (
    <Modal visible transparent onRequestClose={cerrar}>
      <View style={styles.fondo}>
        <Pressable style={StyleSheet.absoluteFill} accessible={false} onPress={cerrar} />
        <Animated.View
          entering={SUBE_PANEL_VIAL}
          style={[
            styles.panel,
            {
              backgroundColor: c.card,
              paddingBottom: Math.max(inset.bottom, 16),
              maxHeight: Math.min(height * 0.62, height - inset.top - 98),
            },
          ]}>
          {velocidad !== undefined && <Velocimetro velocidad={velocidad} />}
          <View style={[styles.manija, { backgroundColor: c.borderStrong }]} />
          <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={styles.contenido}>
            {children}
          </ScrollView>
        </Animated.View>
      </View>
    </Modal>
  );
}

export function ReporteVial({
  cerrar,
  actualizar,
  lectura,
  velocidad,
}: { lectura: Location.LocationObject | null } & Props) {
  const c = useTheme();
  const [gps, setGps] = useState(lectura);
  const [punto, setPunto] = useState<Coordenada | null>(null);
  const [tipo, elegir] = useState<TipoAlerta>();
  const [error, setError] = useState('');
  const [enviando, enviar] = useState(false);
  const lock = useRef(false);
  const yo = useAppStore((s) => s.yo);
  useEffect(() => {
    if (gps) return;
    let activo = true;
    const timer = setTimeout(() => {
      activo = false;
      setError('No pudimos obtener tu ubicación. Volvé a intentarlo.');
    }, 12000);
    Location.getCurrentPositionAsync({ accuracy: Location.Accuracy.High })
      .then(
        (pos) => {
          if (!activo) return;
          if (Date.now() - pos.timestamp > 15000)
            setError('No hay una ubicación GPS reciente. Volvé a intentarlo.');
          else setGps(pos);
        },
        () => {
          if (activo) setError('No pudimos obtener tu ubicación. Revisá el GPS.');
        },
      )
      .finally(() => clearTimeout(timer));
    return () => {
      activo = false;
      clearTimeout(timer);
    };
  }, [gps]);
  useEffect(() => {
    if (!gps) return;
    let activo = true;
    const controlador = new AbortController();
    const limite = setTimeout(() => controlador.abort(), 10000);
    calleDelAviso(gps.coords, controlador.signal)
      .then((calle) => {
        if (!activo) return;
        if (calle) setPunto(calle);
        else
          setError(
            `No encontramos una calle a menos de ${RADIO_CALLE} m. Acercate a una calle y volvé a intentarlo.`,
          );
      })
      .catch(() => {
        if (activo)
          setError('No pudimos localizar la calle. Revisá la conexión y volvé a intentarlo.');
      })
      .finally(() => clearTimeout(limite));
    return () => {
      activo = false;
      clearTimeout(limite);
      controlador.abort();
    };
  }, [gps]);
  async function publicar() {
    if (!punto || !tipo || lock.current || !supabase || !yo) return;
    lock.current = true;
    enviar(true);
    setError('');
    const { error } = await supabase
      .from('alertas_viales')
      .insert({ tipo, latitud: punto.latitude, longitud: punto.longitude });
    lock.current = false;
    enviar(false);
    if (error) {
      setError(
        error.code === '23505'
          ? 'Ya publicaste este aviso hace menos de un minuto.'
          : 'No se pudo publicar. Revisá tu conexión y reintentá.',
      );
      return;
    }
    actualizar();
    cerrar();
  }
  const volver = () => {
    if (!lock.current) cerrar();
  };
  return (
    <PanelVial cerrar={volver} velocidad={velocidad}>
      <View style={styles.fila}>
        <ThemedText type="title" style={{ flex: 1, fontSize: 24, lineHeight: 30 }}>
          {tipo ? 'Confirmar aviso' : '¿Qué ves?'}
        </ThemedText>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Cerrar"
          hitSlop={10}
          onPress={volver}>
          <Icon nombre="cerrar" color={c.text} />
        </Pressable>
      </View>
      <View style={styles.grilla}>
        {(Object.keys(categoriasViales) as TipoAlerta[])
          .filter((t) => !tipo || tipo === t)
          .map((t) => (
            <Pressable
              key={t}
              disabled={!!tipo}
              accessibilityLabel={categoriasViales[t].nombre}
              accessibilityRole={tipo ? 'text' : 'button'}
              onPress={() => elegir(t)}
              style={({ pressed }) => [
                styles.opcion,
                { opacity: pressed ? 0.6 : 1 },
                tipo && { width: '100%' },
              ]}>
              <View style={[styles.circulo, { backgroundColor: c.backgroundElement }]}>
                <IconoVial tipo={t} />
              </View>
              <ThemedText type="smallBold" style={{ textAlign: 'center' }}>
                {categoriasViales[t].nombre}
              </ThemedText>
            </Pressable>
          ))}
      </View>
      {tipo && (
        <ThemedText>
          La comunidad verá el aviso sobre la calle más cercana y tu nombre ({yo?.nombreCompleto})
          durante {tipo === 'robo' ? 24 : 6} horas.
        </ThemedText>
      )}
      {tipo && !punto && !error && <ActivityIndicator color={c.primary} />}
      {!!error && (
        <ThemedText accessibilityRole="alert" themeColor="danger">
          {error}
        </ThemedText>
      )}
      {tipo && (
        <>
          <Button
            titulo="Publicar aviso"
            onPress={publicar}
            deshabilitado={!punto}
            cargando={enviando}
          />
          <Button
            titulo="Cambiar categoría"
            variante="texto"
            deshabilitado={enviando}
            onPress={() => {
              elegir(undefined);
              if (punto) setError('');
            }}
          />
        </>
      )}
    </PanelVial>
  );
}

export function DetalleVial({
  alertas,
  cerrar,
  actualizar,
  velocidad,
}: { alertas: AlertaVial[] } & Props) {
  const [ahora, reloj] = useState(Date.now);
  useEffect(() => {
    const timer = setInterval(() => reloj(Date.now()), 15000);
    return () => clearInterval(timer);
  }, []);
  return (
    <PanelVial cerrar={cerrar} velocidad={velocidad}>
      <ThemedText type="subtitle">
        {alertas.length > 1 ? 'Avisos en esta zona' : 'Aviso vial'}
      </ThemedText>
      {alertas.map((a) => (
        <Detalle key={a.id} alerta={a} ahora={ahora} actualizar={actualizar} />
      ))}
      <Button titulo="Cerrar" variante="secundario" onPress={cerrar} />
    </PanelVial>
  );
}

function Detalle({
  alerta,
  ahora,
  actualizar,
}: {
  alerta: AlertaVial;
  ahora: number;
  actualizar: () => void;
}) {
  const yo = useAppStore((s) => s.yo);
  const perfil = useAppStore((s) => s.usuarios[alerta.autor]);
  const propia = alerta.autor === yo?.id;
  const [nombre, setNombre] = useState<string>();
  const [borrando, borrar] = useState(false);
  const [error, setError] = useState(false);
  useEffect(() => {
    if (propia || perfil || !supabase) return;
    let activo = true;
    void supabase
      .from('perfiles_publicos')
      .select('nombre_completo')
      .eq('id', alerta.autor)
      .maybeSingle()
      .then(({ data }) => {
        if (activo) setNombre(data?.nombre_completo ?? 'Perfil no disponible');
      });
    return () => {
      activo = false;
    };
  }, [alerta.autor, perfil, propia]);
  async function retirar() {
    if (!supabase || borrando) return;
    borrar(true);
    const { error } = await supabase.from('alertas_viales').delete().eq('id', alerta.id);
    setError(!!error);
    if (!error) actualizar();
    borrar(false);
  }
  const categoria = categoriasViales[alerta.tipo];
  return (
    <View style={styles.detalle}>
      <ThemedText type="defaultBold">
        {categoria.icono} {categoria.nombre}
      </ThemedText>
      <ThemedText>
        {propia ? yo.nombreCompleto : (perfil?.nombreCompleto ?? nombre ?? '…')} ·{' '}
        {tiempoRelativo(alerta.creada, ahora)}
      </ThemedText>
      {propia && (
        <Button titulo="Retirar mi aviso" variante="texto" cargando={borrando} onPress={retirar} />
      )}
      {error && <ThemedText themeColor="danger">No se pudo retirar el aviso.</ThemedText>}
    </View>
  );
}
const styles = StyleSheet.create({
  fondo: { flex: 1, justifyContent: 'flex-end', alignItems: 'center' },
  panel: {
    width: '100%',
    maxWidth: 580,
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    boxShadow: '0 -5px 20px rgba(0,0,0,0.18)',
  },
  manija: {
    height: 4,
    width: 50,
    borderRadius: 2,
    alignSelf: 'center',
    marginTop: 11,
    marginBottom: 6,
  },
  contenido: { paddingHorizontal: 18, gap: 12, paddingBottom: 8 },
  grilla: { flexDirection: 'row', flexWrap: 'wrap', rowGap: 22, paddingVertical: 8 },
  circulo: {
    width: 72,
    height: 72,
    borderRadius: 36,
    alignItems: 'center',
    justifyContent: 'center',
  },
  fila: { flexDirection: 'row', alignItems: 'center', gap: 12, paddingVertical: 8 },
  opcion: {
    width: '33.333%',
    paddingHorizontal: 3,
    alignItems: 'center',
    gap: 8,
  },
  detalle: { gap: 6, paddingVertical: 12 },
});
