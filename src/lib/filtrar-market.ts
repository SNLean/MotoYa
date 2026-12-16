import type { Articulo, CategoriaArticulo, EstadoArticulo } from '@/types/models';

type FiltrosMarket = {
  busqueda: string;
  categoria: CategoriaArticulo | 'Cascos' | null;
  estado: EstadoArticulo | null;
  ubicacion: string;
  orden: 'recientes' | 'menor' | 'mayor';
  vista: 'todos' | 'favoritos' | 'propios';
  cuenta?: string;
  favoritos: ReadonlySet<string>;
};

function normalizar(texto: string) {
  return texto.trim().toLowerCase().normalize('NFD').replace(/\p{M}/gu, '');
}

export function filtrarMarket(articulos: Articulo[], filtros: FiltrosMarket): Articulo[] {
  const { categoria, estado, orden, vista, cuenta, favoritos } = filtros;
  const busqueda = normalizar(filtros.busqueda);
  const ubicacion = normalizar(filtros.ubicacion);

  const resultado = articulos.filter((a) => {
    if (vista === 'propios' && (!cuenta || a.vendedorId !== cuenta)) return false;
    if (vista === 'favoritos' && !favoritos.has(a.id)) return false;
    if (estado && a.estado !== estado) return false;
    if (categoria === 'Cascos') {
      if (!/\bcascos?\b/.test(normalizar(a.titulo))) return false;
    } else if (categoria && a.categoria !== categoria) return false;
    if (ubicacion && !normalizar(a.ubicacion).includes(ubicacion)) return false;
    return (
      !busqueda ||
      [a.titulo, a.descripcion, a.ubicacion].some((campo) => normalizar(campo).includes(busqueda))
    );
  });

  return resultado.sort((a, b) => {
    if (orden === 'menor') return a.precio - b.precio;
    if (orden === 'mayor') return b.precio - a.precio;
    return Date.parse(b.creadoEn) - Date.parse(a.creadoEn);
  });
}
