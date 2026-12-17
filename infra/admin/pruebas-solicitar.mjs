import { strict as assert } from 'node:assert';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import { setImmediate } from 'node:timers/promises';
import { JSDOM } from 'jsdom';

const archivo = (nombre) => readFileSync(new URL(nombre, import.meta.url), 'utf8');
const origen = 'http://127.0.0.1:4175';
const user = { id: 'f0555410-698e-4b63-a831-a4043acdcbf4' };

async function abrir(t, { restaurar = false, verificada = false, baja = null, filas, rpc = {} } = {}) {
  const { window: w } = new JSDOM(archivo('solicitar.html'), {
    url: `${origen}/solicitar.html`, runScripts: 'outside-only',
  });
  t.after(() => w.close());
  const $ = (id) => w.document.getElementById(id);
  const llamadas = [];
  const cliente = {
    auth: {
      onAuthStateChange(fn) { w.notificar = fn; },
      getSession: async () => ({ data: { session: restaurar ? { user } : null } }),
      getUser: async () => ({ data: { user } }),
      signInWithPassword: async ({ password }) => password === 'correcta'
        ? { data: { user, session: { user } } } : { error: true },
      async signOut({ scope }) {
        llamadas.push(`salir:${scope}`);
        w.notificar('SIGNED_OUT');
        return {};
      },
    },
    functions: { async invoke(nombre) { llamadas.push(nombre); return {}; } },
    rpc(nombre, args) {
      llamadas.push(nombre);
      return {
        async throwOnError() {
          if (rpc[nombre]) return { data: await rpc[nombre](args) };
          switch (nombre) {
            case 'banco_anuncios':
              assert.equal(args.propias, true);
              return { data: await filas() };
            case 'estado_de_cuenta': return { data: baja };
            case 'mi_sesion_esta_verificada': return { data: await verificada };
            case 'verificar_codigo_de_ingreso':
              if (args.codigo === '012345') verificada = true;
              return { data: args.codigo === '000000' || verificada ? 'ok' : 'incorrecto' };
            default: throw new Error(nombre);
          }
        },
      };
    },
  };
  w.entorno = { origen, produccion: false };
  w.supabase = { createClient: (_, __, { auth }) => {
    assert.equal(auth.storageKey, 'motoya-solicitar-dev');
    assert.equal(auth.detectSessionInUrl, false);
    return cliente;
  } };
  w.crearBanco = (opciones) => {
    w.pintar = opciones.alPintar;
    llamadas.push('crear');
    assert.equal(opciones.admin, false);
    assert.equal(opciones.cliente, cliente);
    assert.equal(opciones.cuenta, user.id);
    assert.equal(opciones.contenedor, $('banco'));
    return {
      async cargar() { llamadas.push('cargar'); $('banco').textContent = 'Solicitud privada'; },
      destruir() { llamadas.push('destruir'); },
    };
  };
  if (filas) w.eval(archivo('banco.js'));
  w.eval(archivo('solicitar.js'));
  await setImmediate();
  async function ingresar(clave = 'correcta') {
    $('correo').value = 'persona@example.org';
    $('clave').value = clave;
    $('ingreso').requestSubmit();
    await setImmediate();
  }
  return { w, $, llamadas, ingresar };
}

test('contraseña, reenvío, código y confirmación del servidor antes de cargar; salida local', async t => {
  const { w, $, llamadas, ingresar } = await abrir(t);
  assert.equal(w.document.querySelector('#panel, script[src="/admin.js"]'), null);
  await ingresar('mal');
  assert.equal($('clave').value, '');
  assert.deepEqual(llamadas, []);
  await ingresar();
  assert.equal($('verificacion').hidden, false);
  $('reenviar').click();
  await setImmediate();
  assert.equal(llamadas.filter(x => x === 'mandar-codigo').length, 2);
  for (const codigo of ['999999', '000000']) {
    $('codigo').value = codigo;
    $('verificacion').requestSubmit();
    await setImmediate();
    assert.equal($('codigo').value, '');
    assert.ok($('estado').textContent);
    assert.ok(!llamadas.includes('crear'));
  }
  $('codigo').value = '012345';
  $('verificacion').requestSubmit();
  await setImmediate();
  assert.deepEqual(llamadas.slice(-3), ['mi_sesion_esta_verificada', 'crear', 'cargar']);
  assert.equal($('banco').hidden, false);
  w.pintar([]);
  assert.match($('orientacion').textContent, /se registra tu ficha/);
  $('salir').click();
  await setImmediate();
  assert.deepEqual(llamadas.slice(-2), ['destruir', 'salir:local']);
  assert.equal($('banco').textContent, '');
  assert.equal($('ingreso').hidden, false);
  w.pintar([{ estado: 'pendiente' }]);
  assert.equal($('resumen').hidden, true);
  assert.equal($('pendientes').textContent, '');
});

test('el banco real actualiza las aprobaciones propias sin perder el borrador al volver', async t => {
  const ficha = { id: 'f1', nombre: '<b>Taller</b>', propietario: user.id, estado: 'pendiente', zonas: [] };
  const propia = { id: 'p1', solicitante: user.id, marca: 'Taller', estado: 'pendiente', emprendimiento: ficha };
  const datos = [propia, { solicitante: 'otra', marca: 'Ajena', estado: 'activo' }];
  const { w, $, llamadas } = await abrir(t, {
    restaurar: true, verificada: true, filas: () => datos,
    rpc: {
      avisos_ads: () => propia.estado === 'activo' ? [aviso] : [],
      mis_estadisticas_ads: () => informe([campana]),
    },
  });
  const cambiar = async estado => {
    Object.defineProperty(w.document, 'visibilityState', { configurable: true, value: estado });
    w.document.dispatchEvent(new w.Event('visibilitychange'));
    await setImmediate();
  };
  assert.equal($('pendientes').textContent, '1');
  assert.match($('avisos').textContent, /no tenés avisos/);
  assert.equal($('aprobadas').textContent, '0');
  assert.match($('fichas').textContent, /<b>Taller<\/b>Ficha en revisión/);
  assert.equal($('fichas').querySelector('b'), null);
  assert.doesNotMatch($('banco').textContent, /Ajena/);
  const form = $('banco').querySelector('form');
  form.closest('details').open = true;
  form.elements.marca.value = 'Mi borrador';
  await cambiar('hidden');
  assert.equal(llamadas.filter(x => x === 'banco_anuncios').length, 1);
  ficha.estado = propia.estado = 'activo';
  datos.push({ ...propia, estado: 'pausado' }, { ...propia, estado: 'rechazado' });
  await cambiar('visible');
  assert.match($('avisos').textContent, /Aprobada/);
  assert.equal(llamadas.filter(x => x === 'mis_estadisticas_ads').length, 2);
  assert.equal($('fichas').childElementCount, 1);
  assert.match($('fichas').textContent, /Ficha aprobada/);
  assert.equal($('pendientes').textContent, '0');
  assert.equal($('aprobadas').textContent, '2');
  assert.equal($('rechazadas').textContent, '1');
  assert.ok(form.isConnected && form.closest('details').open);
  assert.equal(form.elements.marca.value, 'Mi borrador');
  w.notificar('SIGNED_IN', { user: { id: 'otra' } });
  await cambiar('visible');
  assert.equal(llamadas.filter(x => x === 'banco_anuncios').length, 2);
  assert.equal($('seguimiento').hidden, true);
  assert.equal($('fichas').textContent, '');
  assert.equal($('avisos').textContent + $('resultados').textContent + $('sin-leer').textContent, '');
  assert.equal($('banco').textContent, '');
});

const aviso = { id: 'a1', anuncio: 'p1', codigo: 'MY1', tipo: 'aprobado', fecha: '2026-12-01T12:00:00Z', leido: false };
const campana = { id: 'p1', codigo: 'MY1', marca: 'Taller', impresiones: 150, alcance: 85, clics: 0 };
const informe = campanas => ({ inicio: '2026-11-02', hoy: '2026-12-01', campanas });
const piezas = [
  { id: 'p1', solicitante: user.id, enlace: 'https://example.org' },
  { id: 'p2', solicitante: user.id },
  { id: 'p3', solicitante: 'otra' },
];

test('avisos y recomendaciones por pieza propia; texto seguro y lectura confirmada aunque se repinte', async t => {
  const lectura = Promise.withResolvers();
  const ids = [];
  const { w, $ } = await abrir(t, { restaurar: true, verificada: true, rpc: {
    avisos_ads: () => [
      aviso, { ...aviso, id: 'a2', tipo: 'rechazado', motivo: '<img src=x>' },
      { ...aviso, id: 'a3', tipo: 'vencido', leido: true },
      { ...aviso, id: 'a4', anuncio: 'p3', codigo: 'Ajena' },
    ],
    leer_aviso_ads: ({ aviso }) => {
      ids.push(aviso);
      if (ids.length === 1) throw new Error('privado');
      return lectura.promise;
    },
    mis_estadisticas_ads: () => informe([
      campana, { ...campana, id: 'p2', codigo: 'MY2', marca: '<b>Local</b>' },
      { ...campana, id: 'p3', marca: 'Ajena' },
    ]),
  } });
  w.pintar(piezas);
  await setImmediate();
  assert.doesNotMatch($('seguimiento').textContent, /Ajena/);
  assert.equal($('seguimiento').querySelector('img, b'), null);
  assert.match($('avisos').textContent, /Aprobada.*Rechazada.*<img src=x>.*Vencida.*Leído/);
  assert.match($('sin-leer').textContent, /2 sin leer/);
  assert.match($('resultados').textContent, /02\/11\/2026.*01\/12\/2026.*no garantizan/);
  const [uno, dos] = $('resultados').querySelectorAll('section');
  assert.match(uno.textContent, /MY1.*Impresiones150Alcance85Clics0.*ningún clic/);
  assert.match(dos.textContent, /MY2.*no tiene enlace/);
  const boton = $('avisos').querySelectorAll('button')[1];
  boton.click();
  await setImmediate();
  assert.match($('avisos').textContent, /Volvé a intentarlo/);
  boton.click();
  boton.click();
  w.pintar(piezas);
  await setImmediate();
  assert.equal($('avisos').querySelectorAll('button')[1].disabled, true);
  lectura.resolve();
  await setImmediate();
  assert.deepEqual(ids, ['a2', 'a2']);
  assert.match($('sin-leer').textContent, /1 sin leer/);
});

test('los errores son independientes y las respuestas viejas no pisan cambios ni reaparecen al salir', async t => {
  const demora = Promise.withResolvers();
  const tarde = Promise.withResolvers();
  let carga = 0;
  const { w, $ } = await abrir(t, { restaurar: true, verificada: true, rpc: {
    avisos_ads: () => {
      if (++carga === 1) return demora.promise;
      if (carga === 3) throw new Error('privado');
      return [aviso];
    },
    mis_estadisticas_ads: () => {
      if (carga === 2) throw new Error('privado');
      return carga === 4 ? tarde.promise : informe([campana]);
    },
    leer_aviso_ads: () => tarde.promise,
  } });
  w.pintar(piezas);
  w.pintar(piezas);
  await setImmediate();
  demora.resolve([]);
  await setImmediate();
  assert.match($('avisos').textContent, /Aprobada/);
  assert.match($('resultados').textContent, /Actualizar/);
  w.pintar(piezas);
  await setImmediate();
  assert.match($('avisos').textContent, /Actualizar/);
  assert.match($('resultados').textContent, /MY1/);
  assert.doesNotMatch($('seguimiento').textContent, /privado/);
  w.pintar(piezas);
  await setImmediate();
  $('avisos').querySelector('button').click();
  $('salir').click();
  tarde.resolve(informe([campana]));
  await setImmediate();
  assert.equal($('avisos').textContent + $('resultados').textContent + $('sin-leer').textContent, '');
});

test('la baja impide enviar códigos y restaurar incluso una sesión verificada', async t => {
  for (const restaurar of [false, true]) {
    const { $, llamadas, ingresar } = await abrir(t, { restaurar, verificada: true, baja: '2027-01-01' });
    if (!restaurar) await ingresar();
    assert.deepEqual(llamadas, ['estado_de_cuenta', 'salir:local']);
    assert.match($('estado').textContent, /desactivada/);
  }
});

test('restaurar sin código no reenvía el correo y permite cancelar', async t => {
  const { $, llamadas } = await abrir(t, { restaurar: true });
  assert.deepEqual(llamadas, ['estado_de_cuenta', 'mi_sesion_esta_verificada']);
  assert.equal($('verificacion').hidden, false);
  $('salir').click();
  assert.equal(llamadas.at(-1), 'salir:local');
});

test('restaura sin rol y destruye las solicitudes al cambiar de cuenta', async t => {
  const { w, $, llamadas } = await abrir(t, { restaurar: true, verificada: true });
  assert.deepEqual(llamadas, ['estado_de_cuenta', 'mi_sesion_esta_verificada', 'crear', 'cargar']);
  w.notificar('SIGNED_IN', { user: { id: 'otra' } });
  assert.equal(llamadas.at(-1), 'destruir');
  assert.equal($('banco').textContent, '');
});

test('una comprobación tardía no vuelve a abrir la cuenta tras salir en otra pestaña', async t => {
  const { promise, resolve } = Promise.withResolvers();
  const { w, $, llamadas } = await abrir(t, { restaurar: true, verificada: promise });
  w.notificar('SIGNED_OUT');
  resolve(true);
  await setImmediate();
  assert.ok(!llamadas.includes('crear'));
  assert.equal($('banco').hidden, true);
});
