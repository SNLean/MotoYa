import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import { JSDOM } from 'jsdom';

const codigo = readFileSync(new URL('./estadisticas.js', import.meta.url), 'utf8');
const inicio = '2024-02-28';
const hoy = '2024-03-01';
const total = { impresiones: 12000, alcance: 4000, clics: 150 };
const diario = [
  { dia: hoy, impresiones: 4000, alcance: 2500, clics: 50 },
  { dia: inicio, impresiones: 8000, alcance: 3000, clics: 100 },
];
const datos = { inicio, hoy, total, diario, campanas: [] };

function entorno(t) {
  const { window } = new JSDOM('<main></main>', { runScripts: 'outside-only' });
  t.after(() => window.close());
  window.eval(codigo);
  const panel = window.document.querySelector('main');
  return { panel, pintar: window.pintarEstadisticas.bind(null, panel) };
}

const textos = (elementos) => Array.from(elementos, (elemento) => elemento.textContent);

test('usa el alcance del período, ordena las fechas y completa el día bisiesto sin actividad', (t) => {
  const { panel, pintar } = entorno(t);
  pintar(datos, inicio, hoy);
  assert.deepEqual(textos(panel.querySelectorAll('dd')), [
    '12.000',
    '4.000',
    '150',
    '1,25 %',
    '3,00',
  ]);
  const tabla = panel.querySelector('table');
  assert.ok(tabla.getAttribute('aria-label'));
  assert.equal(tabla.querySelectorAll('th[scope=col]').length, 6);
  assert.deepEqual(textos(tabla.querySelectorAll('th[scope=row]')), [
    '28/02/2024',
    '29/02/2024',
    '01/03/2024',
  ]);
  assert.deepEqual(textos(tabla.tBodies[0].rows[1].cells), ['29/02/2024', '0', '0', '0', '—', '—']);
  assert.match(panel.querySelector('svg title').textContent, /28\/02\/2024 · Impresiones: 8\.000/);
  assert.equal(panel.querySelector('style, [style]'), null);
});

test('distingue las piezas, escapa el contenido y conserva dos versiones del mismo día', async (t) => {
  const { panel, pintar } = entorno(t);
  const fondo = {
    ...total,
    id: '12345678-1234-4123-8123-123456789012',
    marca: 'Local',
    version: 2,
  };
  const banco = {
    ...fondo,
    codigo: 'B-25',
    texto: '<img src=x onerror=alert()>',
    origen: 'banco',
    activa: true,
    diario: [
      { ...diario[0], version: 2 },
      { ...diario[1], dia: hoy, version: 1 },
    ],
  };
  const muro = {
    ...fondo,
    id: 'abcdef01-1234-4123-8123-123456789012',
    origen: 'muro',
    activa: false,
    diario: [],
  };
  pintar({ ...datos, campanas: [banco, muro] }, inicio, hoy);
  const [primera, segunda] = panel.querySelectorAll('section');
  assert.match(primera.textContent, /B-25.*Banco · Encendida/);
  assert.ok(primera.textContent.includes(banco.texto));
  assert.match(segunda.textContent, /abcdef01.*Muro · Apagada/);
  assert.equal(panel.querySelector('img'), null);
  const detalle = primera.querySelector('details');
  const listo = new Promise((resolve) =>
    detalle.addEventListener('toggle', resolve, { once: true }),
  );
  detalle.open = true;
  await listo;
  assert.deepEqual(textos(detalle.querySelectorAll('tbody td:first-of-type')), ['1', '2']);
  assert.equal(detalle.querySelector('[style]'), null);
});

test('al cambiar a un solo día sin actividad reemplaza el informe y evita divisiones por cero', (t) => {
  const { panel, pintar } = entorno(t);
  pintar(datos, inicio, hoy);
  pintar({ ...datos, diario: [], total: { impresiones: 0, alcance: 0, clics: 0 } }, hoy, hoy);
  assert.equal(panel.querySelectorAll('tbody tr').length, 1);
  assert.deepEqual(textos(panel.querySelectorAll('dd')), ['0', '0', '0', '—', '—']);
  assert.match(panel.textContent, /No hubo actividad/);
  assert.doesNotMatch(panel.textContent, /NaN|Infinity|∞/);
  assert.equal(panel.querySelector('svg'), null);
});
