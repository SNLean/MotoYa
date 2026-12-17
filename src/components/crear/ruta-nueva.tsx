import { useEffect, useMemo, useRef, useState } from 'react';
import {
  KeyboardAvoidingView,
  Modal,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  TextInput,
  View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { BuscadorDeDirecciones } from '@/components/mapa/buscador-de-direcciones';
import CapturaRuta from '@/components/mapa/captura-ruta';
import { Mapa } from '@/components/mapa/mapa';
import { Button } from '@/components/ui/button';
import { Icon, type NombreIcono } from '@/components/ui/icon';
import { RutaAdjunta } from '@/components/ruta-adjunta';
import { ThemedText } from '@/components/themed-text';
import { Fuentes, MaxContentWidth, Radius, Spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';
import { avisarError } from '@/lib/avisos';
import { guardarBorrador, leerBorrador } from '@/lib/borrador-publicacion';
import { nombreDeCoordenada, tramosDeLaRuta, type Coordenada, type Parada } from '@/lib/paradas';
import { ErrorDeRuta, pedirRuta } from '@/lib/ruta';
import { ajustarTrazado, armarRutaCompartida, type BorradorRuta } from '@/lib/ruta-compartida';
import { vibrarExito } from '@/lib/vibracion';
import { useAppStore } from '@/store/app-store';
import type { MiPerfil } from '@/types/models';

const MAXIMO = 1000;
/** En la vista web el campo no dibuja el contorno de foco del navegador. */
const SIN_CONTORNO = Platform.OS === 'web' ? ({ outlineStyle: 'none' } as object) : null;

type Props = { yo: MiPerfil; alPublicar: () => void };

/**
 * Compartir un recorrido en una sola pantalla: desde, hasta, el mapa y publicar.
 * El camino se calcula solo al tener los dos puntos y se corrige arrastrando la línea.
 */
export function RutaNueva({ yo, alPublicar }: Props) {
  const c = useTheme();
  const insets = useSafeAreaInsets();
  const [inicial] = useState(() => leerBorrador(yo.id));
  const [texto, setTexto] = useState(inicial.texto);
  const [paradas, setParadas] = useState<(Parada | null)[]>(
    inicial.ruta?.ruta.paradas ?? [null, null],
  );
  const [editando, editar] = useState<number | null>(null);
  const [enMapa, mostrarMapa] = useState(false);
  const [punto, marcar] = useState<Parada | null>(null);
  const [sinEditor, setSinEditor] = useState(false);
  const [tocandoMapa, setTocandoMapa] = useState(false);
  const [anterior, guardarAnterior] = useState<BorradorRuta>();
  const [ajustando, ajustar] = useState(false);
  const [falloAjuste, avisar] = useState('');
  const [enviando, setEnviando] = useState(false);
  const ocupado = useRef(false);
  const [resultado, setResultado] = useState<{
    paradas: (Parada | null)[];
    borrador?: BorradorRuta;
    error?: string;
  }>();
  const vigente = resultado?.paradas === paradas ? resultado : undefined;
  const borrador =
    vigente?.borrador ?? (paradas === inicial.ruta?.ruta.paradas ? inicial.ruta : undefined);
  const error = vigente?.error;
  const calculando = !borrador && !error && !paradas.includes(null);

  useEffect(() => {
    guardarBorrador(yo.id, { texto, fotos: inicial.fotos, ruta: borrador });
  }, [yo.id, texto, inicial.fotos, borrador]);

  useEffect(() => {
    if (!calculando) return;
    const lugares = paradas.filter((p) => p !== null);
    const tramos = tramosDeLaRuta(null, lugares);
    if (!tramos) return;
    let activo = true;
    pedirRuta(tramos)
      .then((r) => {
        if (!activo) return;
        setResultado({
          paradas,
          borrador: {
            guias: [],
            ruta: armarRutaCompartida(
              'planificada',
              r.puntos,
              lugares,
              r.distanciaMetros,
              r.duracionSegundos,
            ),
          },
        });
      })
      .catch((e) => {
        if (!activo) return;
        setResultado({
          paradas,
          error: e instanceof ErrorDeRuta ? e.message : 'No pudimos armar el recorrido.',
        });
      });
    return () => {
      activo = false;
    };
  }, [calculando, paradas]);

  // Cambiar el scroll de la pantalla al tocar el mapa no debe reiniciar el gesto.
  const editor = useMemo(() => {
    if (!borrador || sinEditor) return;
    return (
      <CapturaRuta
        puntos={borrador.ruta.puntos}
        guias={borrador.guias}
        alFallar={async () => {
          setSinEditor(true);
          setTocandoMapa(false);
        }}
        alMover={async (desde, hasta, indice) => {
          setTocandoMapa(false);
          ajustar(true);
          avisar('');
          try {
            const nuevo = await ajustarTrazado(borrador, desde, hasta, indice, pedirRuta);
            guardarAnterior(borrador);
            setResultado({ paradas, borrador: nuevo });
          } catch (e) {
            avisar(e instanceof Error ? e.message : 'No se pudo ajustar el recorrido.');
          } finally {
            ajustar(false);
          }
        }}
        dom={{ style: StyleSheet.absoluteFill, scrollEnabled: false }}
      />
    );
  }, [borrador, paradas, sinEditor]);

  function cambiar(nuevas: (Parada | null)[]) {
    avisar('');
    guardarAnterior(undefined);
    setParadas(nuevas);
  }

  function elegir(nombre: string, coordenada: Coordenada, privado = false) {
    if (editando === null) return;
    // No incluir las etiquetas privadas Hogar/Trabajo en la publicación.
    const parada = { nombre: privado ? nombreDeCoordenada(coordenada) : nombre, coordenada };
    const nuevas = paradas.map((p, i) => (i === editando ? parada : p));
    cambiar(nuevas);
    mostrarMapa(false);
    // Con un solo punto cargado, sigue derecho al que falta.
    const falta = nuevas.findIndex((p) => !p);
    editar(falta < 0 ? null : falta);
  }

  function volver() {
    if (enMapa) mostrarMapa(false);
    else editar(null);
  }

  async function enviar() {
    if (ocupado.current || !borrador) return;
    ocupado.current = true;
    setEnviando(true);
    try {
      const { ruta } = borrador;
      const store = useAppStore.getState();
      if (store.yo?.id !== yo.id) return;
      const descripcion = `De ${ruta.paradas[0].nombre} a ${ruta.paradas[ruta.paradas.length - 1].nombre}`;
      await store.publicar(texto.trim() || descripcion, [], ruta);
      // Las fotos de la publicación siguen esperando: solo se limpia lo que se publicó.
      guardarBorrador(yo.id, { texto: '', fotos: inicial.fotos });
      vibrarExito();
      alPublicar();
    } catch (e) {
      avisarError(e);
    } finally {
      ocupado.current = false;
      setEnviando(false);
    }
  }

  const bloqueado = ajustando || enviando;
  const aviso = error || falloAjuste;

  return (
    <KeyboardAvoidingView
      style={[styles.flex, { backgroundColor: c.background }]}
      behavior={Platform.OS === 'ios' ? 'padding' : 'height'}>
      <ScrollView
        style={styles.flex}
        scrollEnabled={!tocandoMapa}
        contentContainerStyle={styles.contenido}
        keyboardShouldPersistTaps="handled">
        <View style={styles.ancho}>
          <View style={styles.puntos}>
            <View style={[styles.campos, { backgroundColor: c.backgroundElement }]}>
              <Punto
                icono="ubicacionActual"
                vacio="Desde"
                parada={paradas[0]}
                deshabilitado={bloqueado}
                onPress={() => editar(0)}
              />
              <View style={[styles.linea, { backgroundColor: c.border }]} />
              <Punto
                icono="destino"
                vacio="Hasta"
                parada={paradas[1]}
                deshabilitado={bloqueado}
                onPress={() => editar(1)}
              />
            </View>
            <Pressable
              accessibilityRole="button"
              accessibilityLabel="Invertir desde y hasta"
              disabled={bloqueado || paradas.every((p) => !p)}
              onPress={() => cambiar([paradas[1], paradas[0]])}
              style={({ pressed }) => [
                styles.invertir,
                pressed && { backgroundColor: c.backgroundElement },
              ]}>
              <Icon nombre="invertir" size={22} color={c.textSecondary} />
            </Pressable>
          </View>

          {borrador ? (
            <RutaAdjunta
              ruta={borrador.ruta}
              sinParadas
              editor={
                editor ? (
                  <View
                    style={StyleSheet.absoluteFill}
                    onTouchStart={() => setTocandoMapa(true)}
                    onTouchEnd={(e) => {
                      if (!e.nativeEvent.touches.length) setTocandoMapa(false);
                    }}
                    onTouchCancel={() => setTocandoMapa(false)}>
                    {editor}
                  </View>
                ) : undefined
              }
            />
          ) : (
            <View style={[styles.hueco, { backgroundColor: c.backgroundElement }]}>
              <Icon nombre="ruta" size={34} color={c.textSecondary} />
            </View>
          )}

          {anterior && (
            <Button
              compacto
              variante="texto"
              titulo="Deshacer"
              deshabilitado={bloqueado}
              onPress={() => {
                avisar('');
                setResultado({ paradas, borrador: anterior });
                guardarAnterior(undefined);
              }}
              style={styles.deshacer}
            />
          )}
          {!!aviso && (
            <ThemedText type="small" themeColor="danger" accessibilityLiveRegion="polite">
              {aviso}
            </ThemedText>
          )}

          <TextInput
            accessibilityLabel="Comentario de la ruta"
            placeholder="Agregá un comentario"
            placeholderTextColor={c.textSecondary}
            value={texto}
            editable={!enviando}
            onChangeText={setTexto}
            multiline
            maxLength={MAXIMO}
            textAlignVertical="top"
            style={[styles.texto, { color: c.text }, SIN_CONTORNO]}
          />
        </View>
      </ScrollView>

      <View style={[styles.pie, { borderTopColor: c.border }]}>
        <Button
          titulo={error ? 'Reintentar' : 'Publicar'}
          cargando={calculando || bloqueado}
          deshabilitado={!borrador && !error}
          onPress={() => (error ? setResultado(undefined) : void enviar())}
          style={styles.publicar}
        />
      </View>

      {editando !== null && (
        <Modal visible animationType="slide" onRequestClose={volver}>
          <View style={[styles.flex, { backgroundColor: c.background }]}>
            {enMapa ? (
              <>
                <View style={[styles.flex, { marginTop: insets.top }]}>
                  <Mapa
                    marcas={[]}
                    onVerAlertas={async () => {}}
                    onCalle={async () => {}}
                    onListo={async () => {}}
                    ubicacion={null}
                    destino={punto}
                    yendo={false}
                    ruta={null}
                    vistaAerea={false}
                    conductor={null}
                    inicio={null}
                    sinMovimiento
                    margenArriba={0}
                    margenAbajo={0}
                    setDestino={marcar}
                  />
                </View>
                <View style={[styles.elegirEnMapa, { paddingBottom: insets.bottom + Spacing.two }]}>
                  <ThemedText numberOfLines={2}>
                    {punto?.nombre ??
                      (Platform.OS === 'web' ? 'Tocá el mapa.' : 'Mantené apretado el mapa.')}
                  </ThemedText>
                  <Button
                    titulo="Usar este punto"
                    deshabilitado={!punto}
                    onPress={() => punto && elegir(punto.nombre, punto.coordenada)}
                  />
                  <Button compacto variante="texto" titulo="Volver" onPress={volver} />
                </View>
              </>
            ) : (
              <BuscadorDeDirecciones
                key={editando}
                etiquetaBusqueda={editando === 0 ? '¿De dónde salís?' : undefined}
                ubicacion={paradas[0]?.coordenada ?? null}
                onCerrar={volver}
                onEncontrada={elegir}
                onElegirEnMapa={() => {
                  marcar(paradas[editando]);
                  mostrarMapa(true);
                }}
              />
            )}
          </View>
        </Modal>
      )}
    </KeyboardAvoidingView>
  );
}

function Punto({
  icono,
  vacio,
  parada,
  deshabilitado,
  onPress,
}: {
  icono: NombreIcono;
  vacio: string;
  parada: Parada | null;
  deshabilitado: boolean;
  onPress: () => void;
}) {
  const c = useTheme();
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={parada ? `${vacio}: ${parada.nombre}` : vacio}
      disabled={deshabilitado}
      onPress={onPress}
      style={({ pressed }) => [styles.punto, pressed && styles.apretado]}>
      <Icon nombre={icono} size={20} color={parada ? c.primary : c.textSecondary} />
      <ThemedText
        type={parada ? 'defaultBold' : 'default'}
        themeColor={parada ? 'text' : 'textSecondary'}
        numberOfLines={1}
        style={styles.flex}>
        {parada?.nombre ?? vacio}
      </ThemedText>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  contenido: { padding: Spacing.three, paddingBottom: Spacing.five, flexGrow: 1 },
  ancho: { width: '100%', maxWidth: MaxContentWidth, alignSelf: 'center', gap: Spacing.three },
  puntos: { flexDirection: 'row', alignItems: 'center', gap: Spacing.one },
  campos: { flex: 1, borderRadius: Radius.medium, overflow: 'hidden' },
  punto: {
    minHeight: 56,
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.two + Spacing.one,
    paddingHorizontal: Spacing.three,
  },
  apretado: { opacity: 0.6 },
  linea: { height: StyleSheet.hairlineWidth, marginStart: 48 },
  invertir: {
    width: 44,
    height: 44,
    borderRadius: Radius.medium,
    alignItems: 'center',
    justifyContent: 'center',
  },
  hueco: {
    aspectRatio: 4 / 3,
    borderRadius: Radius.medium,
    alignItems: 'center',
    justifyContent: 'center',
  },
  deshacer: { alignSelf: 'flex-start' },
  texto: {
    minHeight: 56,
    padding: 0,
    fontFamily: Fuentes.regular,
    fontSize: 17,
    lineHeight: 24,
  },
  pie: {
    borderTopWidth: StyleSheet.hairlineWidth,
    paddingVertical: Spacing.two,
    paddingHorizontal: Spacing.three,
  },
  publicar: { width: '100%', maxWidth: MaxContentWidth, alignSelf: 'center' },
  elegirEnMapa: { padding: Spacing.three, gap: Spacing.two },
});
