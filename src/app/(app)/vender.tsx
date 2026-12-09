import { useRouter } from 'expo-router';
import { useState } from 'react';
import { StyleSheet, View } from 'react-native';

import { ICONO_CATEGORIA } from '@/components/articulo-card';
import { FormScreen } from '@/components/form-screen';
import { SelectorDeFotos } from '@/components/selector-de-fotos';
import { ThemedText } from '@/components/themed-text';
import { Button } from '@/components/ui/button';
import { Chip } from '@/components/ui/chip';
import { TextField } from '@/components/ui/text-field';
import { Spacing } from '@/constants/theme';
import { validarFotos } from '@/lib/fotos';
import { guardarFotos } from '@/lib/fotos-del-telefono';
import { hayErrores, soloDigitos, validarPrecio, validarRequerido } from '@/lib/validacion';
import { useAppStore } from '@/store/app-store';
import { CATEGORIAS_ARTICULO, type CategoriaArticulo, type EstadoArticulo } from '@/types/models';

export default function VenderScreen() {
  const router = useRouter();
  const publicarArticulo = useAppStore((s) => s.publicarArticulo);
  const ciudad = useAppStore((s) => s.yo?.ciudad ?? '');
  const [titulo, setTitulo] = useState('');
  const [precio, setPrecio] = useState('');
  const [categoria, setCategoria] = useState<CategoriaArticulo>('Repuestos');
  const [estado, setEstado] = useState<EstadoArticulo>('Usado');
  const [descripcion, setDescripcion] = useState('');
  const [ubicacion, setUbicacion] = useState(ciudad);
  const [fotos, setFotos] = useState<string[]>([]);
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
      id = publicarArticulo({
        titulo: titulo.trim(),
        precio: Number(soloDigitos(precio)),
        categoria,
        estado,
        descripcion: descripcion.trim(),
        ubicacion: ubicacion.trim(),
        fotos: await guardarFotos(fotos),
      });
    } catch {
      setPublicando(false);
      setErrores({ fotos: 'No pudimos guardar las fotos. Probá de nuevo.' });
      return;
    }
    router.dismiss();
    router.push({ pathname: '/articulo/[id]', params: { id } });
  };

  return (
    <FormScreen pie={<Button titulo="Subilo" onPress={publicar} cargando={publicando} />}>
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
