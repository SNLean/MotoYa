import { Image } from 'expo-image';
import { useRouter } from 'expo-router';
import { useMemo, useState } from 'react';
import {
  FlatList,
  KeyboardAvoidingView,
  Modal,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  TextInput,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { ArticuloCard } from '@/components/articulo-card';
import { MarketVacio } from '@/components/market-vacio';
import { ThemedText } from '@/components/themed-text';
import { Button } from '@/components/ui/button';
import { Chip } from '@/components/ui/chip';
import { Icon } from '@/components/ui/icon';
import { Fuentes, MaxContentWidth } from '@/constants/theme';
import { useFavoritosMarket } from '@/hooks/use-favoritos-market';
import { useTheme } from '@/hooks/use-theme';
import { filtrarMarket } from '@/lib/filtrar-market';
import { useAppStore } from '@/store/app-store';

type Filtros = Parameters<typeof filtrarMarket>[1];
type Opciones = Pick<Filtros, 'orden' | 'estado' | 'ubicacion'>;
const inicial: Opciones = { orden: 'recientes', estado: null, ubicacion: '' };
const ordenes = {
  recientes: 'Más recientes',
  menor: 'Menor precio',
  mayor: 'Mayor precio',
} as const;
const categorias = [
  'Todo',
  'Motos',
  'Repuestos',
  'Cascos',
  'Indumentaria',
  'Accesorios',
  'Otros',
] as const;
const dibujos = {
  Todo: 'M2 2h9v9H2zM13 2h9v9h-9zM2 13h9v9H2zM13 13h9v9h-9z',
  Motos:
    'M2 7h6l2 2 4-2h2l-1-2h-3V3h4l4 8a5 5 0 1 1-2 1l-1-2-4 7H9a4.5 4.5 0 1 1-4-6h2zm17 7a2.5 2.5 0 1 0 2-1l1 3-2 1zm-14-1a2.5 2.5 0 1 0 2 4H4l2-4z',
  Repuestos:
    'M21 3l-5 5-2-2 5-5a7 7 0 0 0-9 8L2 17a3.5 3.5 0 0 0 5 5l8-8a7 7 0 0 0 6-11ZM5 18a1 1 0 1 1 0 2 1 1 0 1 1 0-2Z',
  Cascos: 'M2 15A10 10 0 0 1 21.6 9H11l2 5 9 1v4L9 22l-7-3Zm12-4h8v2l-7-.7Z',
  Indumentaria: 'M8 2a4 4 0 0 0 8 0l7 4-3 6-2-1v11H6V11l-2 1-3-6Z',
  Accesorios: 'M3 7h4a5 5 0 0 1 10 0h4l1 15H2zm6 0h6a3 3 0 0 0-6 0Z',
  Otros: 'M2 3h10l10 10-9 9L2 11zm5 3a1.5 1.5 0 1 0 0 3 1.5 1.5 0 1 0 0-3Z',
  filtros:
    'M2 5h3a3 3 0 0 1 6 0h11v2H11a3 3 0 0 1-6 0H2zm0 12h11a3 3 0 0 1 6 0h3v2h-3a3 3 0 0 1-6 0H2Z',
  abajo: 'M2 7l10 10L22 7l-2-2-8 8-8-8Z',
};
function Simbolo({
  nombre,
  color,
  size = 22,
}: {
  nombre: keyof typeof dibujos;
  color: string;
  size?: number;
}) {
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="48" height="48" viewBox="0 0 24 24"><path fill="${color}" fill-rule="evenodd" d="${dibujos[nombre]}"/></svg>`;
  return (
    <Image
      source={{ uri: `data:image/svg+xml;base64,${btoa(svg)}` }}
      style={{ width: size, height: size }}
    />
  );
}

export default function MarketScreen() {
  const c = useTheme();
  const papel = c.background;
  const fondo = c.backgroundElement;
  const suave = c.backgroundElement;
  const router = useRouter();
  const articulos = useAppStore((s) => s.articulos);
  const cuenta = useAppStore((s) => s.yo?.id);
  const { favoritos, alternar } = useFavoritosMarket(cuenta);
  const [vista, setVista] = useState<Filtros['vista']>('todos');
  const [busqueda, setBusqueda] = useState('');
  const [categoria, setCategoria] = useState<Filtros['categoria']>(null);
  const [opciones, setOpciones] = useState(inicial);
  const [edicion, setEdicion] = useState<Opciones | null>(null);
  const resultados = useMemo(
    () => filtrarMarket(articulos, { ...opciones, categoria, busqueda, vista, cuenta, favoritos }),
    [articulos, opciones, categoria, busqueda, vista, cuenta, favoritos],
  );
  const filtrando = !!(categoria || busqueda.trim() || opciones.estado || opciones.ubicacion);
  const propios = vista === 'propios';
  const guardados = vista === 'favoritos';
  const vender = () => router.push('/vender');
  const abrir = () => setEdicion(opciones);
  const cerrar = () => setEdicion(null);
  const limpiar = () => {
    setBusqueda('');
    setCategoria(null);
    setOpciones(inicial);
    setVista('todos');
  };
  const conFiltros = !!(opciones.estado || opciones.ubicacion || opciones.orden !== 'recientes');
  const encabezado = (
    <View>
      <View style={s.cabecera}>
        <View style={[s.buscador, { backgroundColor: fondo }]}>
          <Icon nombre="buscar" color={c.textSecondary} size={18} />
          <TextInput
            accessibilityLabel="Buscar en el marketplace"
            placeholder="Buscar en Market"
            placeholderTextColor={c.textSecondary}
            value={busqueda}
            onChangeText={setBusqueda}
            returnKeyType="search"
            style={[s.input, { color: c.text }]}
          />
          {!!busqueda && (
            <Pressable
              accessibilityRole="button"
              accessibilityLabel="Limpiar búsqueda"
              hitSlop={10}
              onPress={() => setBusqueda('')}>
              <Icon nombre="cerrar" color={c.textSecondary} size={16} />
            </Pressable>
          )}
        </View>
        <View style={s.fila}>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Vender algo"
            onPress={vender}
            style={({ pressed }) => [s.accion, { backgroundColor: fondo }, pressed && s.apretado]}>
            <Icon nombre="editar" color={c.text} size={18} />
            <ThemedText style={s.etiqueta}>Vender</ThemedText>
          </Pressable>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Filtros"
            onPress={abrir}
            style={({ pressed }) => [
              s.accion,
              { backgroundColor: conFiltros ? c.primarySoft : fondo },
              pressed && s.apretado,
            ]}>
            <Simbolo nombre="filtros" size={18} color={conFiltros ? c.onPrimarySoft : c.text} />
            <ThemedText style={[s.etiqueta, conFiltros && { color: c.onPrimarySoft }]}>
              Filtros
            </ThemedText>
          </Pressable>
        </View>
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          keyboardShouldPersistTaps="handled"
          style={s.tira}
          contentContainerStyle={s.categorias}>
          {categorias.map((nombre) => {
            const valor = nombre === 'Todo' ? null : nombre;
            const activa = categoria === valor;
            return (
              <Pressable
                accessibilityRole="button"
                accessibilityState={{ selected: activa }}
                key={nombre}
                style={[s.categoria, { backgroundColor: activa ? c.text : suave }]}
                onPress={() => setCategoria(valor)}>
                <ThemedText style={[s.etiqueta, { color: activa ? c.background : c.text }]}>
                  {nombre}
                </ThemedText>
              </Pressable>
            );
          })}
        </ScrollView>
      </View>
      {!!resultados.length && (
        <View style={[s.fila, s.orden]}>
          <ThemedText style={s.subtitulo}>
            {guardados
              ? 'Favoritos'
              : propios
                ? 'Mis publicaciones'
                : filtrando
                  ? 'Resultados'
                  : 'Selección de hoy'}
          </ThemedText>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Filtrar por ubicación"
            onPress={abrir}
            style={s.zona}>
            <Icon nombre="origen" size={16} color={c.primary} />
            <ThemedText numberOfLines={1} style={[s.chico, { color: c.primary, flexShrink: 1 }]}>
              {opciones.ubicacion || 'Toda Argentina'}
            </ThemedText>
          </Pressable>
        </View>
      )}
    </View>
  );
  const sinProductos = !filtrando && !guardados;
  return (
    <SafeAreaView edges={['top', 'left', 'right']} style={[s.flex, { backgroundColor: papel }]}>
      <View style={[s.fila, s.titulo]}>
        <ThemedText accessibilityRole="header" style={s.nombre}>
          Market
        </ThemedText>
        {(['favoritos', 'propios'] as const).map((tipo) => (
          <Pressable
            key={tipo}
            accessibilityRole="button"
            accessibilityLabel={tipo === 'favoritos' ? 'Favoritos' : 'Mis publicaciones'}
            accessibilityState={{ selected: vista === tipo }}
            onPress={() => {
              limpiar();
              setVista(vista === tipo ? 'todos' : tipo);
            }}
            style={({ pressed }) => [s.atajo, pressed && s.apretado]}>
            <Icon
              nombre={
                tipo === 'favoritos' ? (vista === tipo ? 'meGustaActivo' : 'meGusta') : 'perfil'
              }
              size={24}
              color={vista === tipo ? c.primary : c.text}
            />
          </Pressable>
        ))}
      </View>
      <FlatList
        style={{ backgroundColor: papel }}
        data={resultados}
        keyExtractor={(a) => a.id}
        numColumns={2}
        contentContainerStyle={s.lista}
        columnWrapperStyle={s.columnas}
        keyboardShouldPersistTaps="handled"
        ListHeaderComponent={encabezado}
        renderItem={({ item, index }) => (
          <>
            <ArticuloCard
              articulo={item}
              favorito={favoritos.has(item.id)}
              alFavorito={() => alternar(item.id)}
            />
            {index % 2 === 0 && index === resultados.length - 1 && <View style={s.flex} />}
          </>
        )}
        ListEmptyComponent={
          <View style={s.vacio}>
            <MarketVacio />
            <ThemedText style={s.mensaje}>
              {filtrando
                ? 'No encontramos resultados'
                : guardados
                  ? 'Todavía no guardaste favoritos'
                  : propios
                    ? 'Todavía no publicaste nada'
                    : 'Sé el primero en publicar en tu zona'}
            </ThemedText>
            <ThemedText themeColor="textSecondary" style={s.ayuda}>
              {filtrando
                ? 'Probá otra búsqueda o cambiá los filtros.'
                : guardados
                  ? 'Tocá el corazón de una publicación para guardarla.'
                  : 'Publicá gratis tu moto, repuestos o accesorios.'}
            </ThemedText>
            {sinProductos ? (
              <Button titulo="Vender algo" icono="editar" onPress={vender} />
            ) : (
              <Button titulo="Ver todas las publicaciones" onPress={limpiar} />
            )}
          </View>
        }
      />
      {edicion && (
        <Modal transparent animationType="fade" onRequestClose={cerrar}>
          <KeyboardAvoidingView
            behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
            style={s.modal}>
            <Pressable
              accessibilityLabel="Cerrar filtros"
              accessibilityRole="button"
              onPress={cerrar}
              style={StyleSheet.absoluteFill}
            />
            <ScrollView
              keyboardShouldPersistTaps="handled"
              style={[s.panel, { backgroundColor: papel }]}
              contentContainerStyle={s.opciones}>
              <View style={s.fila}>
                <ThemedText style={s.subtitulo}>Filtros</ThemedText>
                <Pressable
                  accessibilityRole="button"
                  hitSlop={12}
                  accessibilityLabel="Cancelar"
                  onPress={cerrar}>
                  <Icon nombre="cerrar" color={c.text} />
                </Pressable>
              </View>
              <ThemedText type="defaultBold">Ubicación</ThemedText>
              <TextInput
                accessibilityLabel="Barrio, ciudad o provincia"
                value={edicion.ubicacion}
                placeholder="Barrio, ciudad o provincia"
                placeholderTextColor={c.textSecondary}
                style={[
                  s.campo,
                  { color: c.text, borderColor: c.border, backgroundColor: c.backgroundElement },
                ]}
                onChangeText={(ubicacion) => setEdicion({ ...edicion, ubicacion })}
              />
              <ThemedText type="defaultBold">Estado</ThemedText>
              <View style={s.grupo}>
                {([null, 'Nuevo', 'Usado'] as const).map((estado) => (
                  <Chip
                    key={estado ?? 'todos'}
                    texto={estado ?? 'Todos'}
                    seleccionado={edicion.estado === estado}
                    onPress={() => setEdicion({ ...edicion, estado })}
                  />
                ))}
              </View>
              <ThemedText type="defaultBold">Ordenar por</ThemedText>
              <View style={s.grupo}>
                {(Object.keys(ordenes) as Opciones['orden'][]).map((orden) => (
                  <Chip
                    key={orden}
                    texto={ordenes[orden]}
                    seleccionado={edicion.orden === orden}
                    onPress={() => setEdicion({ ...edicion, orden })}
                  />
                ))}
              </View>
              <Button
                titulo="Aplicar filtros"
                onPress={() => {
                  setOpciones({ ...edicion, ubicacion: edicion.ubicacion.trim() });
                  cerrar();
                }}
              />
              <Button
                titulo="Limpiar filtros"
                variante="texto"
                onPress={() => {
                  setOpciones(inicial);
                  setCategoria(null);
                  setBusqueda('');
                  cerrar();
                }}
              />
            </ScrollView>
          </KeyboardAvoidingView>
        </Modal>
      )}
    </SafeAreaView>
  );
}
const s = StyleSheet.create({
  flex: { flex: 1 },
  fila: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  apretado: { opacity: 0.6 },
  titulo: {
    width: '100%',
    maxWidth: MaxContentWidth,
    alignSelf: 'center',
    paddingHorizontal: 16,
    paddingVertical: 10,
  },
  nombre: { flex: 1, fontFamily: Fuentes.bold, fontSize: 28, lineHeight: 34, letterSpacing: -1 },
  atajo: { width: 44, height: 44, alignItems: 'center', justifyContent: 'center' },
  accion: {
    flex: 1,
    minHeight: 44,
    borderRadius: 10,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
  },
  tira: { marginHorizontal: -16 },
  lista: { width: '100%', maxWidth: MaxContentWidth, alignSelf: 'center', paddingBottom: 32 },
  columnas: { paddingHorizontal: 6, gap: 6, marginBottom: 18 },
  cabecera: { paddingHorizontal: 16, paddingBottom: 8, gap: 10 },
  buscador: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 12,
    gap: 8,
    borderRadius: 14,
    minHeight: 48,
  },
  input: { flex: 1, fontFamily: Fuentes.regular, fontSize: 15, paddingVertical: 10 },
  zona: { flexDirection: 'row', alignItems: 'center', gap: 6, minHeight: 44 },
  categorias: { gap: 8, paddingHorizontal: 16 },
  categoria: {
    minHeight: 44,
    paddingHorizontal: 16,
    borderRadius: 10,
    alignItems: 'center',
    justifyContent: 'center',
  },
  etiqueta: { fontFamily: Fuentes.semibold, fontSize: 14, lineHeight: 18 },
  chico: { fontFamily: Fuentes.semibold, fontSize: 13, lineHeight: 18 },
  orden: { paddingHorizontal: 16, paddingBottom: 6 },
  subtitulo: {
    flex: 1,
    fontFamily: Fuentes.bold,
    fontSize: 20,
    lineHeight: 25,
    letterSpacing: -0.5,
  },
  vacio: { paddingTop: 32, paddingHorizontal: 24, alignItems: 'center', gap: 12 },
  mensaje: {
    fontFamily: Fuentes.bold,
    fontSize: 23,
    lineHeight: 27,
    letterSpacing: -0.6,
    maxWidth: 280,
    textAlign: 'center',
  },
  ayuda: { textAlign: 'center', maxWidth: 290, fontSize: 15, lineHeight: 21, marginBottom: 6 },
  modal: { flex: 1, justifyContent: 'flex-end', backgroundColor: 'rgba(17, 24, 39, 0.45)' },
  panel: {
    flexGrow: 0,
    maxHeight: '90%',
    width: '100%',
    maxWidth: MaxContentWidth,
    alignSelf: 'center',
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
  },
  opciones: { padding: 22, paddingBottom: 40, gap: 14 },
  campo: {
    fontFamily: Fuentes.regular,
    fontSize: 16,
    borderWidth: 1,
    borderRadius: 12,
    padding: 13,
  },
  grupo: { flexDirection: 'row', flexWrap: 'wrap', gap: 9, marginBottom: 6 },
});
