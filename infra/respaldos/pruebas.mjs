import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { randomBytes } from 'node:crypto';
import { mkdir, mkdtemp, readFile, readdir, rm, stat, writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import test from 'node:test';
import { copiar, cuarentena, fecha, fuentesReales, sincronizarBajas } from './respaldo.mjs';

const inicio = Date.parse('2026-12-13T02:59:59Z');
const sello = '12-12-2026-23-59-59';
const clave = randomBytes(32);
const objeto = { bucket: 'privado', ruta: 'uno/foto #ñ.jpg', bytes: 3, version: 'v1' };
const config = { proyecto: 'x'.repeat(20), pgBin: '.', serviceRole: 'simulada', recuperacion: 'revision-fixture' };

test('registro cifrado: aplica cambios pendientes, detecta retrocesos y nunca revive una eliminación', async t => {
  const base = await carpeta(t);
  const huella = 'a'.repeat(64);
  const eventos = [['1', huella, 'activa', '100', null]];
  const sync = (activas, iniciar = false) =>
    sincronizarBajas(base, clave, config, iniciar, async () => ({ eventos, activas }));
  await assert.rejects(sync([huella]));
  assert.deepEqual(await sync([huella], true), [huella]);
  await assert.rejects(sync([huella], true));
  eventos.push(['2', huella, 'pendiente', '110', '200']);
  assert.deepEqual(await sync([]), []);
  await assert.rejects(sync([huella]));
  eventos.push(['3', huella, 'activa', '120', null]);
  assert.deepEqual(await sync([huella]), [huella]);
  eventos.push(['4', huella, 'eliminada', '125', null]);
  assert.deepEqual(await sync([]), []);
  const archivo = join(base, config.proyecto, 'indice.gcm');
  const bytes = await readFile(archivo);
  assert(!bytes.includes(huella));
  const baja = eventos.pop();
  await assert.rejects(sync([huella]));
  eventos.push(baja, ['5', huella, 'activa', '130', null]);
  await assert.rejects(sync([huella]));
  eventos.pop();
  await assert.rejects(sincronizarBajas(base, clave, config, false, async () => { throw Error('sin red'); }));
  assert.deepEqual(await readFile(archivo), bytes);
  bytes[15] ^= 1;
  await writeFile(archivo, bytes);
  await assert.rejects(sync([]));
});

async function carpeta(t) {
  const base = await mkdtemp(join(import.meta.dirname, '.prueba-'));
  t.after(() => rm(base, { recursive: true, force: true }));
  return base;
}

function fuentes(tar, cuerpo = 'abc', lista = () => [objeto]) {
  return fuentesReales(config, (exe, args) => {
    if (exe.endsWith('pg_dump.exe')) return [Buffer.from('PGDMP-ficticio')];
    assert.equal(exe, 'ssh.exe');
    assert(args.includes('-oStrictHostKeyChecking=yes'));
    return [tar];
  }, async (url, opciones) => {
    assert(url.endsWith('/privado/uno/foto%20%23%C3%B1.jpg'));
    assert.equal(opciones.redirect, 'error');
    assert.equal(opciones.headers.apikey, config.serviceRole);
    assert(!new Headers(opciones.headers).has('Authorization'));
    return new Response(cuerpo);
  }, async () => ({ stdout: JSON.stringify(lista()) }));
}

test('el pool de sesión usa TLS verificado y la identidad del proyecto tanto al listar como al copiar', async () => {
  const pooler = 'aws-2-us-east-1.pooler.supabase.com';
  const comprobar = env => {
    assert.equal(env.PGHOST, pooler);
    assert.equal(env.PGUSER, `postgres.${config.proyecto}`);
    assert.equal(env.PGPORT, '5432');
    assert.equal(env.PGSSLMODE, 'verify-full');
  };
  const fuentes = fuentesReales({ ...config, pooler }, (_, __, env) => {
    comprobar(env);
    return [];
  }, undefined, async (_, __, { env }) => {
    comprobar(env);
    return { stdout: '[]' };
  });
  await fuentes.next();
  await fuentes.return();
  await assert.rejects(fuentesReales({ ...config, pooler: `${pooler}.example.org` }).next(), assert.AssertionError);
});

test('copia cifrada y recuperación aislada, incluido tar real; no pisa ni admite alteraciones', async t => {
  const base = await carpeta(t);
  const destino = join(base, 'aislado');
  const medio = randomBytes(120000);
  await writeFile(join(base, 'medio.webp'), medio);
  const tar = execFileSync('tar', ['-cf', '-', '-C', base, 'medio.webp']);
  assert.equal(await copiar(base, clave, fuentes(tar), inicio), sello);
  const dir = join(base, sello);
  for (const nombre of await readdir(dir)) {
    const contenido = await readFile(join(dir, nombre));
    assert(!contenido.includes('PGDMP-ficticio') && !contenido.includes('privado') && !contenido.includes(medio));
  }
  await assert.rejects(cuarentena(base, sello, randomBytes(32), destino));
  await cuarentena(base, sello, clave, destino);
  assert.equal(await readFile(join(destino, 'base.dump'), 'utf8'), 'PGDMP-ficticio');
  assert.equal(await readFile(join(destino, 'objeto-0'), 'utf8'), 'abc');
  const m = JSON.parse(await readFile(join(destino, 'inventario.json')));
  assert.deepEqual(m.archivos.at(-1).objeto, { ...objeto, proyecto: config.proyecto });
  assert.deepEqual(execFileSync('tar', ['-xOf', join(destino, 'historias.tar'), 'medio.webp']), medio);
  await assert.rejects(cuarentena(base, sello, clave, destino));
  const ruta = join(dir, 'objeto-0.gcm');
  const bytes = await readFile(ruta);
  bytes[bytes.length - 1] ^= 1;
  await writeFile(ruta, bytes);
  await assert.rejects(cuarentena(base, sello, clave, join(base, 'otra')));
  assert(!(await readdir(base)).includes('otra'));
});

test('retención al cumplir 30 días, solo después de copia válida', async t => {
  const base = await carpeta(t);
  const dia = 86400000;
  const tar = Buffer.from('simulado');
  await mkdir(join(base, 'ajena'));
  await copiar(base, clave, fuentes(tar), inicio);
  await copiar(base, clave, fuentes(tar), inicio + 29 * dia);
  const ahora = inicio + 30 * dia;
  await assert.rejects(copiar(base, clave, fuentes(tar, 'ab', () => [{ ...objeto, version: 'v2' }]), ahora));
  let n = 0;
  await assert.rejects(copiar(base, clave, fuentes(tar, 'abc', () => n++ ? [] : [objeto]), ahora));
  assert.deepEqual((await readdir(base)).sort(), [sello, fecha(ahora - dia), 'ajena'].sort());
  await copiar(base, clave, fuentes(tar), ahora);
  assert.deepEqual((await readdir(base)).sort(), [fecha(ahora), fecha(ahora - dia), 'ajena'].sort());
});

test('Storage solo descarga cambios y restaura tras reordenar, borrar y vencer la primera copia', async t => {
  const base = await carpeta(t);
  const descargas = [];
  const dia = 86400000;
  const copia = (dias, lista) => copiar(base, clave, fuentesReales(config,
    () => [Buffer.from('fijo')],
    async url => {
      const ruta = url.split('/').at(-1);
      descargas.push(ruta);
      return new Response(lista.find(o => o.ruta === ruta).version === 'v2' ? 'xyz' : 'abc');
    }, async () => ({ stdout: JSON.stringify(lista) })), inicio + dias * dia);
  const [a, b, c] = ['a','b','c'].map(ruta => ({ ...objeto, ruta }));
  await copia(0, [a, b]);
  const segundo = await copia(1, [b, c]);
  assert.equal((await stat(join(base, segundo, 'objeto-0.gcm'))).nlink, 2);
  const tercero = await copia(31, [b, { ...c, version: 'v2' }]);
  assert.deepEqual(descargas, ['a','b','c','c']);
  assert.deepEqual(await readdir(base), [tercero]);
  const destino = join(base, 'clon');
  await cuarentena(base, tercero, clave, destino);
  assert.equal(await readFile(join(destino, 'objeto-0'), 'utf8'), 'abc');
  assert.equal(await readFile(join(destino, 'objeto-1'), 'utf8'), 'xyz');
  const m = JSON.parse(await readFile(join(destino, 'inventario.json')));
  assert.deepEqual(m.archivos.filter(a => a.objeto).map(a => a.objeto.ruta), ['b','c']);
});

test('no reutiliza piezas corruptas ni objetos sin versión', async t => {
  const base = await carpeta(t);
  const tar = Buffer.from('tar');
  await copiar(base, clave, fuentes(tar), inicio);
  await writeFile(join(base, sello, 'objeto-0.gcm'), 'dañado');
  const siguiente = await copiar(base, clave, fuentes(tar), inicio + 1000);
  await cuarentena(base, siguiente, clave, join(base, 'clon'));
  const sinVersion = () => [{ ...objeto, version: null }];
  await copiar(base, clave, fuentes(tar, 'abc', sinVersion), inicio + 2000);
  const ultimo = await copiar(base, clave, fuentes(tar, 'xyz', sinVersion), inicio + 3000);
  await cuarentena(base, ultimo, clave, join(base, 'final'));
  assert.equal(await readFile(join(base, 'final', 'objeto-0'), 'utf8'), 'xyz');
});

test('una carpeta ajena con formato de fecha se conserva y se informa el fallo', async t => {
  const base = await carpeta(t);
  const ajena = join(base, '01-01-2020-00-00-00');
  await mkdir(ajena);
  await writeFile(join(ajena, 'otro'), 'intacto');
  await assert.rejects(copiar(base, clave, fuentes(Buffer.from('tar')), inicio), AggregateError);
  assert.equal(await readFile(join(ajena, 'otro'), 'utf8'), 'intacto');
  await cuarentena(base, sello, clave, join(base, 'clon'));
});
