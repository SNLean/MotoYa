import { strict as assert } from 'node:assert';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import { JSDOM } from 'jsdom';

function panel(t, consultar) {
  const archivo = (nombre) => readFileSync(new URL(nombre, import.meta.url), 'utf8');
  const { window: w } = new JSDOM(archivo('index.html'), { runScripts: 'outside-only' });
  t.after(() => w.close());
  w.eval(archivo('estadisticas.js'));
  w.eval(archivo('analisis.js'));
  // En Argentina aún es 1 de marzo, incluso después de medianoche UTC.
  w.Date = class extends Date {
    constructor(...args) {
      super(...(args.length ? args : ['2028-03-02T01:00:00Z']));
    }
  };
  const $ = (id) => w.document.getElementById(id);
  const analisis = w.crearAnalisis(
    {
      rpc(nombre, args) {
        assert.equal(nombre, 'estadisticas_ads');
        return { throwOnError: async () => ({ data: await consultar(args) }) };
      },
    },
    () => analisis.limpiar(),
  );
  return { $, analisis };
}

const informe = {
  inicio: '2028-01-01',
  hoy: '2028-03-01',
  total: { impresiones: 0, clics: 0, alcance: 0 },
  diario: [],
  campanas: [],
};

test('períodos argentinos inclusivos, año bisiesto, fechas inválidas y comienzo del historial', async (t) => {
  const llamadas = [];
  const { $, analisis } = panel(t, (args) => {
    llamadas.push(args);
    return { ...informe, inicio: '2028-02-10' };
  });
  await analisis.mostrar('estadisticas', {});
  assert.equal(llamadas[0].desde, '2028-02-01');
  assert.equal(llamadas[0].hasta, '2028-03-01');
  assert.match($('informe-ads').textContent, /10\/02\/2028/);
  const rango = $('rango-ads');
  rango.value = 'anterior';
  await rango.onchange();
  assert.equal(llamadas[1].hasta, '2028-02-29');
  rango.value = 'personalizado';
  rango.onchange();
  $('desde-ads').value = '2028-02-04';
  $('hasta-ads').value = '2028-02-03';
  await $('periodo-ads').onsubmit({ preventDefault() {} });
  assert.equal(llamadas.length, 2);
  $('hasta-ads').value = '2028-02-05';
  await $('periodo-ads').onsubmit({ preventDefault() {} });
  assert.match($('estado-analisis').textContent, /historial comienza/);
  assert.equal($('informe-ads').textContent, '');
});

test('la fatiga exige repetición, CTR en descenso, muestra suficiente y la misma versión', async (t) => {
  const diario = Array.from({ length: 14 }, (_, i) => ({
    dia: `2028-02-${16 + i}`,
    version: 2,
    impresiones: 20,
    clics: i < 7 ? 2 : 1,
  }));
  const base = {
    diario,
    activa: true,
    origen: 'banco',
    version: 2,
    impresiones: 280,
    alcance: 100,
  };
  const campanas = [
    { ...base, id: 'a', marca: 'Taller' },
    { ...base, id: 'b', marca: 'Tienda', alcance: 250 },
    { ...base, id: 'c', marca: 'Nueva', version: 3 },
    { ...base, id: 'd', marca: 'Pausada', activa: false },
    { ...base, id: 'e', marca: 'Pocos datos', diario: diario.slice(5) },
    { ...base, id: 'f', marca: 'Sin enlace' },
    { ...base, id: 'g', marca: 'Vencida' },
  ];
  const { $, analisis } = panel(t, ({ desde, hasta }) => {
    assert.equal(desde, '2028-02-16');
    assert.equal(hasta, '2028-02-29');
    return { ...informe, campanas };
  });
  const acciones = [];
  await analisis.mostrar('optimizacion', {
    pieza: (id) => ({
      id,
      version: 2,
      enlace: id === 'f' ? null : 'https://ejemplo.com',
      codigo: id,
      fin: id === 'g' ? '2028-02-28' : null,
    }),
    abrirAnuncio: (pieza, previa) => acciones.push([pieza.id, previa]),
  });
  const filas = [...$('informe-ads').querySelectorAll('article')];
  assert.equal(filas.length, 5);
  assert.equal(filas.filter((f) => f.textContent.includes('Posible fatiga')).length, 1);
  assert.match(filas[0].textContent, /Taller.*Posible fatiga/);
  assert.match(filas[1].textContent, /Tienda.*Bajaron/);
  assert.match(filas[2].textContent, /Sin enlace comercial/);
  assert.equal(filas.filter((f) => f.textContent.includes('En observación')).length, 2);
  assert.deepEqual(acciones, []);
  filas[0].querySelector('button').click();
  assert.deepEqual(acciones, [['a', true]]);
});

test('al cerrar sesión un informe tardío no vuelve a mostrar datos', async (t) => {
  const espera = Promise.withResolvers();
  const { $, analisis } = panel(t, () => espera.promise);
  const carga = analisis.mostrar('estadisticas', {});
  analisis.limpiar();
  espera.resolve(informe);
  await carga;
  assert.equal($('informe-ads').textContent, '');
  assert.ok($('analisis').hidden);
});
