import { expect, it, jest } from '@jest/globals';
import { armarMuro, destinoComercial, prepararAnuncio, type Asignacion } from '../promociones';

const originales = Array.from({ length: 17 }, (_, i) => ({
  id: String(i),
  autorId: String(i),
  texto: 'Hola',
  creadaEn: '2026-12-15',
  meGusta: [],
  comentarios: [],
}));
const oferta = { ...originales[0], id: 'oferta' };
const catalogo = [{ id: oferta.id, marca: 'Taller', autor: oferta.autorId }];
const asignaciones = new Map([[8, oferta.id]]);

it('mantiene el orden de las ocho publicaciones antes de insertar una promoción sin duplicarla', () => {
  const filas = armarMuro([oferta, ...originales], catalogo, asignaciones, 200);
  expect(filas[8]).toEqual({ publicacion: oferta, posicion: 8, marca: 'Taller' });
  expect(filas.filter((f) => !f.marca).map((f) => f.publicacion)).toEqual(originales);
  expect(filas).toHaveLength(18);
});

it('no abre un espacio sin ocho publicaciones ni al eliminar la publicación elegida', () => {
  expect(armarMuro([oferta, ...originales], catalogo, asignaciones, 8)).toHaveLength(7);
  const filas = armarMuro(originales, catalogo, asignaciones, 200);
  expect(filas.map((f) => f.publicacion)).toEqual(originales);
});

it('al pausar una promoción, el original vuelve a su posición cronológica sin etiqueta', () => {
  const filas = armarMuro([oferta, ...originales], [], asignaciones, 200);
  expect(filas[0].publicacion).toEqual(oferta);
  expect(filas.some((f) => f.marca)).toBe(false);
});

const banco = { id: 'aviso', marca: 'Cascos', texto: 'Nuevos #cascos', fotos: [] };
const ruta = '12121212-1234-4212-8123-123456789012/12121212-1234-4212-8123-123456789013';

it('alterna el banco y el Muro sin crear un autor ficticio ni sumar espacios', async () => {
  const anuncio = await prepararAnuncio({ ...banco, anuncio: banco }, async () => []);
  expect(anuncio).toBeDefined();
  const elegidas = new Map<number, Asignacion>([
    [8, anuncio!],
    [16, oferta.id],
  ]);
  const filas = armarMuro([oferta, ...originales], catalogo, elegidas, 200);
  expect(filas[8].anuncio).toEqual(anuncio);
  expect(filas[8].publicacion).toBeUndefined();
  expect(filas[17].publicacion).toBe(oferta);
  expect(filas).toHaveLength(19);
  expect(armarMuro(originales, [], elegidas, 200)[8].anuncio).toBe(anuncio);
});

it('solo usa medios firmados en el orden de portada, logo y video', async () => {
  const anuncio = { ...banco, fotos: [ruta + '.jpeg'], logo: ruta + '.png', video: ruta + '.mp4' };
  const datos = await prepararAnuncio({ ...banco, anuncio }, async (rutas) =>
    rutas.map((r) => `https://storage/${r}`),
  );
  expect(datos?.fotos).toEqual([`https://storage/${ruta}.jpeg`]);
  expect(datos?.logo).toBe(`https://storage/${ruta}.png`);
  expect(datos?.video).toBe(`https://storage/${ruta}.mp4`);
  expect(await prepararAnuncio({ ...banco, anuncio }, async () => [])).toBeUndefined();
});

it('no pide firmas de anuncios vencidos ni de archivos externos', async () => {
  const firmar = jest.fn(async () => []);
  for (const anuncio of [
    { ...banco, fotos: ['https://otro.com/archivo.png'] },
    { ...banco, fin: '2000-01-01', logo: ruta + '.png' },
  ]) {
    expect(await prepararAnuncio({ ...banco, anuncio }, firmar)).toBeUndefined();
  }
  expect(firmar).not.toHaveBeenCalled();
  expect(destinoComercial('https://wa.me/549123')).toBe('https://wa.me/549123');
  for (const enlace of [
    'javascript:alert(1)',
    'http://ejemplo.com',
    'https://instagram.com@otro.com',
  ]) {
    expect(destinoComercial(enlace)).toBeUndefined();
  }
});
