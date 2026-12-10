import { Stack, useLocalSearchParams, useRouter } from 'expo-router';
import { useState } from 'react';
import { StyleSheet, View } from 'react-native';

import { ICONO_CATEGORIA } from '@/components/articulo-card';
import { FormScreen } from '@/components/form-screen';
import { SelectorDeFotos } from '@/components/selector-de-fotos';
import { ThemedText } from '@/components/themed-text';
import { Button } from '@/components/ui/button';
import { Chip } from '@/components/ui/chip';
import { EmptyState } from '@/components/ui/empty-state';
import { TextField } from '@/components/ui/text-field';
import { Spacing } from '@/constants/theme';
import { validarFotos } from '@/lib/fotos';
import { ErrorDatos } from '@/lib/datos/error';
import { borrarFotos, guardarFotos } from '@/lib/fotos-del-telefono';
import { hayErrores, soloDigitos, validarPrecio, validarRequerido } from '@/lib/validacion';
import { useAppStore } from '@/store/app-store';
import {
  CATEGORIAS_ARTICULO,
  type Articulo,
  type CategoriaArticulo,
  type EstadoArticulo,
} from '@/types/models';

/**
 * Publicar un artículo o, con `?id=`, editar uno propio que no esté vendido
 * (mismo formulario, con los datos y las fotos cargados).
 */
export default function VenderScreen() {
  const { id } = useLocalSearchParams<{ id?: string }>();
  const miId = useAppStore((s) => s.yo?.id);
  const original = useAppStore((s) => (id ? s.articulos.find((a) => a.id === id) : undefined));

  if (!id) return <Formulario />;
  if (!original || original.vendedorId !== miId || original.vendidoEn) {
    return (
      <>
        <Stack.Screen options={{ title: 'Editar artículo' }} />
        <EmptyState icono="market" titulo="Este artículo ya no se puede editar" />
      </>
    );
  }
  return <Formulario original={original} />;
}

function Formulario({ original }: { original?: Articulo }) {
  const router = useRouter();
  const publicarArticulo = useAppStore((s) => s.publicarArticulo);
  const editarArticulo = useAppStore((s) => s.editarArticulo);
  const ciudad = useAppStore((s) => s.yo?.ciudad ?? '');
  const miId = useAppStore((s) => s.yo?.id ?? '');
  const [titulo, setTitulo] = useState(original?.titulo ?? '');
  const [precio, setPrecio] = useState(original ? String(original.precio) : '');
  const [categoria, setCategoria] = useState<CategoriaArticulo>(original?.categoria ?? 'Repuestos');
  const [estado, setEstado] = useState<EstadoArticulo>(original?.estado ?? 'Usado');
  const [descripcion, setDescripcion] = useState(original?.descripcion ?? '');
  const [ubicacion, setUbicacion] = useState(original?.ubicacion ?? ciudad);
  const [fotos, setFotos] = useState<string[]>(original?.fotos ?? []);
  const [publicando, setPublicando] = useState(false);
  const [errores, setErrores] = useState<Record<string, string | undefined>>({});

  const cambiarFotos = (nuevas: string[]) => {
    setFotos(nuevas);
    setErrores((e) => ({ ...e, fotos: undefined }));
  };

  const publicar = async () => {
    const nuevos = {
      fotos: validarFotos(fotos) ?? undefined,
      titulo: validarRequerido(titulo, '¿Qué vendés?', 60) ?? undefined,
      precio: validarPrecio(precio) ?? undefined,
      ubicacion: validarRequerido(ubicacion, '¿Dónde se retira?', 60) ?? undefined,
    };
    setErrores(nuevos);
    if (hayErrores(nuevos)) return;
    setPublicando(true);
    let id: string;
    try {
      const datos = {
        titulo: titulo.trim(),
        precio: Number(soloDigitos(precio)),
        categoria,
        estado,
        descripcion: descripcion.trim(),
        ubicacion: ubicacion.trim(),
        fotos: await guardarFotos(fotos, miId),
      };
      if (original) {
        // Se pudo vender mientras se editaba: no se pisa.
        if (!(await editarArticulo(original.id, datos))) throw new Error('No se pudo editar.');
        // Las fotos que se sacaron ya no las usa nadie.
        borrarFotos(original.fotos.filter((f) => !datos.fotos.includes(f)));
        id = original.id;
      } else {
        id = await publicarArticulo(datos);
      }
    } catch (error) {
      setPublicando(false);
      setErrores({
        fotos:
          error instanceof ErrorDatos
            ? error.message
            : original
              ? 'No pudimos guardar los cambios. Probá de nuevo.'
              : 'No pudimos guardar las fotos. Probá de nuevo.',
      });
      return;
    }
    if (original) {
      router.back();
      return;
    }
    router.dismiss();
    router.push({ pathname: '/articulo/[id]', params: { id } });
  };

  return (
    <FormScreen
      pie={
        <Button
          titulo={original ? 'Guardar cambios' : 'Subilo'}
          onPress={publicar}
          cargando={publicando}
        />
      }>
      {original ? <Stack.Screen options={{ title: 'Editar artículo' }} /> : null}
      <SelectorDeFotos fotos={fotos} onCambiar={cambiarFotos} error={errores.fotos} />
      <TextField
        etiqueta="Título"
        placeholder="Ej.: Casco rebatible talle M"
        value={titulo}
        onChangeText={setTitulo}
        error={errores.titulo}
      />
      <TextField
        etiqueta="Precio"
        placeholder="En pesos"
        value={precio}
        onChangeText={setPrecio}
        error={errores.precio}
        keyboardType="number-pad"
      />
      <View style={styles.grupo}>
        <ThemedText type="smallBold">Categoría</ThemedText>
        <View style={styles.chips}>
          {CATEGORIAS_ARTICULO.map((cat) => (
            <Chip
              key={cat}
              texto={cat}
              icono={ICONO_CATEGORIA[cat]}
              seleccionado={categoria === cat}
              onPress={() => setCategoria(cat)}
            />
          ))}
        </View>
      </View>
      <View style={styles.grupo}>
        <ThemedText type="smallBold">Estado</ThemedText>
        <View style={styles.chips}>
          <Chip
            texto="Nuevo"
            seleccionado={estado === 'Nuevo'}
            onPress={() => setEstado('Nuevo')}
          />
          <Chip
            texto="Usado"
            seleccionado={estado === 'Usado'}
            onPress={() => setEstado('Usado')}
          />
        </View>
      </View>
      <TextField
        etiqueta="Descripción"
        placeholder="Contá el estado, medidas, si tiene papeles…"
        value={descripcion}
        onChangeText={setDescripcion}
        multiline
        maxLength={500}
      />
      <TextField
        etiqueta="Ubicación"
        placeholder="Ciudad o barrio"
        value={ubicacion}
        onChangeText={setUbicacion}
        error={errores.ubicacion}
      />
    </FormScreen>
  );
}

const styles = StyleSheet.create({
  grupo: {
    gap: Spacing.two,
  },
  chips: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: Spacing.two,
  },
});
