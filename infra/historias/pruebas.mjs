import assert from 'node:assert/strict';
import { Buffer } from 'node:buffer';
import { execFile } from 'node:child_process';
import { randomUUID } from 'node:crypto';
import { once } from 'node:events';
import { mkdir, mkdtemp, readFile, readdir, rm, utimes, writeFile } from 'node:fs/promises';
import { createServer, request } from 'node:http';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { Readable } from 'node:stream';
import { test } from 'node:test';
import { promisify } from 'node:util';
import { crearServicio } from './servidor.mjs';

const ejecutar = promisify(execFile);
const jwt = 'usuario.verificado.firma';
const cabeceras = { Authorization: `Bearer ${jwt}` };
const propietario = randomUUID();

async function escuchar(t, servidor) {
  servidor.listen(0, '127.0.0.1');
  await once(servidor, 'listening');
  t.after(() => new Promise((resolver) => servidor.close(resolver)));
  return `http://127.0.0.1:${servidor.address().port}`;
}

async function preparar(t) {
  const raiz = await mkdtemp(join(tmpdir(), 'historias-test-'));
  t.after(() => rm(raiz, { recursive: true, force: true }));
  const archivos = join(raiz, 'archivos');
  const filas = new Map();
  const llamadas = [];
  const opciones = {};
  const mock = createServer(async (req, res) => {
    const url = new URL(req.url, 'http://localhost');
    const ruta = url.pathname.split('/').at(-1);
    const servicio = ['historias_publicar', 'historias'].includes(ruta);
    const responder = (dato, estado = 200) => res.writeHead(estado, { 'Content-Type': 'application/json' })
      .end(JSON.stringify(dato));
    if (req.headers.apikey !== (servicio ? 'rol' : 'publica')
      || (servicio && req.headers.authorization !== undefined)) return responder(null, 500);
    if (!servicio && req.headers.authorization !== `Bearer ${jwt}`) return responder(null, 401);
    const partes = [];
    for await (const parte of req) partes.push(parte);
    const cuerpo = partes.length ? JSON.parse(Buffer.concat(partes)) : undefined;
    llamadas.push({ ruta, cuerpo });
    const fila = filas.get(cuerpo?.historia);
    switch (ruta) {
      case 'user': return responder({ id: propietario });
      case 'historias_ocultos':
        await opciones.esperar;
        return opciones.verificada === false ? responder(null, 403) : responder([]);
      case 'historias_publicar':
        filas.set(cuerpo.historia, cuerpo);
        return responder(cuerpo.historia, opciones.errorAlPublicar ? 500 : 200);
      case 'historias_permitida': return responder(Boolean(fila) && opciones.permitida !== false);
      case 'historias_borrar':
        return responder(opciones.permitida !== false && filas.delete(cuerpo.historia));
      case 'historias': {
        if (req.headers.prefer !== 'count=exact' || opciones.errorAlLimpiar) return responder(null, 500);
        const ids = url.searchParams.get('id').slice(4, -1).split(',');
        const resultado = ids.filter((id) => filas.has(id)).map((id) => ({ id }));
        res.setHeader('Content-Range', resultado.length ? `0-${resultado.length - 1}/${resultado.length}` : '*/0');
        return responder(opciones.truncarLimpieza ? [] : resultado);
      }
      default: return responder(null, 500);
    }
  });
  const url = await escuchar(t, mock);
  const servicio = await crearServicio({ url, clavePublica: 'publica', claveServicio: 'rol', raiz: archivos });
  const base = await escuchar(t, servicio.servidor);
  return { raiz, archivos, filas, llamadas, opciones, base, limpiar: servicio.limpiarHuerfanas };
}

function subir(base, bytes, mime) {
  return fetch(`${base}/historias`, {
    method: 'POST', headers: { ...cabeceras, 'Content-Type': mime }, body: bytes,
  });
}

function verificarWebp(datos) {
  assert.equal(datos.toString('ascii', 0, 4), 'RIFF');
  assert.equal(datos.toString('ascii', 8, 12), 'WEBP');
  for (let cursor = 12; cursor + 8 <= datos.length;) {
    assert.notEqual(datos.toString('ascii', cursor, cursor + 4), 'EXIF');
    const longitud = datos.readUInt32LE(cursor + 4);
    cursor += 8 + longitud + (longitud % 2);
  }
}

test('autorización por solicitud, publicación de foto sin EXIF, rango y borrado', async (t) => {
  const { raiz, archivos, filas, llamadas, opciones, base } = await preparar(t);
  const original = join(raiz, 'foto.jpg');
  await ejecutar('ffmpeg', ['-v', 'error', '-f', 'lavfi', '-i', 'color=s=32x64', '-frames:v', '1', original]);
  const jpeg = await readFile(original);
  const exif = Buffer.from('ffe1001645786966000049492a0008000000000000000000', 'hex');
  const entrada = Buffer.concat([jpeg.subarray(0, 2), exif, jpeg.subarray(2)]);

  opciones.verificada = false;
  assert.equal((await subir(base, entrada, 'image/jpeg')).status, 403);
  assert.deepEqual(await readdir(archivos), []);
  assert.deepEqual(llamadas.map(({ ruta }) => ruta), ['user', 'historias_ocultos']);
  assert.equal((await fetch(`${base}/historias`, { method: 'POST' })).status, 401);

  opciones.verificada = true;
  const respuesta = await subir(base, entrada, 'image/jpeg');
  assert.equal(respuesta.status, 201, await respuesta.clone().text());
  const { id } = await respuesta.json();
  assert.deepEqual(filas.get(id), { historia: id, medio: 'foto', propietario });
  assert.deepEqual((await readdir(join(archivos, id))).sort(), ['medio.webp', 'miniatura.webp']);
  const ruta = `${base}/historias/${id}`;
  assert.equal((await fetch(ruta)).status, 401);
  for (const url of [ruta, `${ruta}/miniatura`]) {
    const medio = await fetch(url, { headers: cabeceras });
    assert.equal(medio.status, 200);
    assert.match(medio.headers.get('cache-control'), /no-store/);
    assert.equal(medio.headers.get('content-type'), 'image/webp');
    const datos = Buffer.from(await medio.arrayBuffer());
    verificarWebp(datos);
    for (const [range, inicio, fin] of [['bytes=0-3', 0, 3], ['bytes=4-', 4, datos.length - 1],
      ['bytes=-5', datos.length - 5, datos.length - 1]]) {
      const parcial = await fetch(url, { headers: { ...cabeceras, Range: range } });
      assert.equal(parcial.status, 206);
      assert.equal(parcial.headers.get('content-range'), `bytes ${inicio}-${fin}/${datos.length}`);
      assert.deepEqual(Buffer.from(await parcial.arrayBuffer()), datos.subarray(inicio, fin + 1));
    }
    const imposible = await fetch(url, { headers: { ...cabeceras, Range: 'bytes=999999-' } });
    assert.equal(imposible.status, 416);
    assert.equal(imposible.headers.get('content-range'), `bytes */${datos.length}`);
  }
  opciones.permitida = false;
  assert.equal((await fetch(ruta, { headers: { ...cabeceras, Range: 'bytes=0-1' } })).status, 404);
  assert.equal((await fetch(`${ruta}/miniatura`, { headers: cabeceras })).status, 404);
  assert.equal((await fetch(ruta, { method: 'DELETE', headers: cabeceras })).status, 404);
  assert.deepEqual(await readdir(archivos), [id]);
  opciones.permitida = true;
  assert.equal((await fetch(ruta, { method: 'DELETE', headers: cabeceras })).status, 204);
  assert.deepEqual(await readdir(archivos), []);
});

test('video de 60 s inclusive, rechazo de exceso y contenedor de salida', async (t) => {
  const { raiz, base, filas, archivos } = await preparar(t);
  for (const segundos of [61, 60]) {
    const ruta = join(raiz, `video-${segundos}.mp4`);
    await ejecutar('ffmpeg', ['-v', 'error', '-f', 'lavfi', '-i', 'color=s=32x64:r=2',
      '-f', 'lavfi', '-i', 'anullsrc=r=48000', '-t', String(segundos), '-c:v', 'libx264', '-c:a', 'aac', ruta]);
    const respuesta = await subir(base, await readFile(ruta), 'video/mp4');
    if (segundos > 60) {
      assert.equal(respuesta.status, 422);
      assert.deepEqual(await respuesta.json(), { error: 'video_supera_60_segundos' });
      assert.deepEqual(await readdir(archivos), []);
      assert.equal(filas.size, 0);
      continue;
    }
    assert.equal(respuesta.status, 201, await respuesta.clone().text());
    const { id } = await respuesta.json();
    assert.equal(filas.get(id).medio, 'video');
    const url = `${base}/historias/${id}`;
    const video = await fetch(url, { headers: cabeceras });
    assert.equal(video.headers.get('content-type'), 'video/mp4');
    const mp4 = Buffer.from(await video.arrayBuffer());
    assert.ok(mp4.indexOf('moov') < mp4.indexOf('mdat'));
    const salida = join(raiz, 'salida.mp4');
    await writeFile(salida, mp4);
    const { stdout } = await ejecutar('ffprobe', ['-v', 'error', '-show_streams', '-show_format', '-of', 'json', salida]);
    const { streams, format } = JSON.parse(stdout);
    assert.deepEqual(streams.map((pista) => pista.codec_name), ['h264', 'aac']);
    assert.equal(streams[0].pix_fmt, 'yuv420p');
    assert.equal(streams[0].r_frame_rate, '30/1');
    assert.equal(Number(format.duration), 60);
    const miniatura = await fetch(`${url}/miniatura`, { headers: cabeceras });
    verificarWebp(Buffer.from(await miniatura.arrayBuffer()));
  }
  assert.equal((await subir(base, Buffer.from('no soy video'), 'video/mp4')).status, 422);
  assert.equal((await subir(base, Buffer.from('no soy imagen'), 'image/svg+xml')).status, 415);
});

test('acota cargas y rechaza Content-Length excesivo antes de recibir bytes', async (t) => {
  const { base, opciones, archivos } = await preparar(t);
  const excesiva = await new Promise((resolver, rechazar) => {
    const req = request(`${base}/historias`, {
      method: 'POST',
      headers: { ...cabeceras, 'Content-Type': 'image/jpeg', 'Content-Length': 150 * 1024 * 1024 + 1, Expect: '100-continue' },
    }, (res) => { res.resume(); resolver(res.statusCode); });
    req.on('error', rechazar);
    req.on('continue', () => req.destroy(new Error('Aceptó carga excesiva')));
    req.flushHeaders();
  });
  assert.equal(excesiva, 413);
  const chunked = await new Promise((resolver, rechazar) => {
    const req = request(`${base}/historias`, {
      method: 'POST', headers: { ...cabeceras, 'Content-Type': 'image/jpeg' },
    }, (res) => { res.resume(); resolver(res.statusCode); });
    req.on('error', rechazar);
    Readable.from((function* () {
      const bloque = Buffer.alloc(5 * 1024 * 1024);
      for (let i = 0; i < 30; i++) yield bloque;
      yield Buffer.alloc(1);
    })()).pipe(req);
  });
  assert.equal(chunked, 413);
  assert.deepEqual(await readdir(archivos), []);
  let desbloquear;
  opciones.esperar = new Promise((resolver) => { desbloquear = resolver; });
  const intentos = Array.from({ length: 5 }, () => subir(base, Buffer.from('invalida'), 'image/jpeg'));
  try {
    assert.equal((await Promise.race(intentos)).status, 503);
  } finally {
    desbloquear();
  }
  const estados = (await Promise.all(intentos)).map((respuesta) => respuesta.status).sort();
  assert.deepEqual(estados, [422, 422, 422, 422, 503]);
});

test('limpieza solo borra huérfanos antiguos y conserva publicaciones de resultado incierto', async (t) => {
  const { raiz, archivos, opciones, filas, base, limpiar } = await preparar(t);
  const original = join(raiz, 'foto.png');
  await ejecutar('ffmpeg', ['-v', 'error', '-f', 'lavfi', '-i', 'color=s=32x64', '-frames:v', '1', original]);
  opciones.errorAlPublicar = true;
  assert.equal((await subir(base, await readFile(original), 'image/png')).status, 502);
  const [existente] = filas.keys();
  const huerfana = randomUUID();
  const incompleta = `.carga-${randomUUID()}`;
  const reciente = randomUUID();
  const fecha = new Date(Date.now() - 48 * 60 * 60_000);
  for (const id of [huerfana, incompleta, reciente, 'ajena']) await mkdir(join(archivos, id));
  for (const id of [existente, huerfana, incompleta, 'ajena']) await utimes(join(archivos, id), fecha, fecha);
  opciones.errorAlLimpiar = true;
  await assert.rejects(limpiar(), /supabase_no_disponible/);
  assert.ok((await readdir(archivos)).includes(huerfana));
  opciones.errorAlLimpiar = false;
  opciones.truncarLimpieza = true;
  await assert.rejects(limpiar(), /respuesta_supabase_incompleta/);
  assert.ok((await readdir(archivos)).includes(huerfana));
  opciones.truncarLimpieza = false;
  await limpiar();
  assert.deepEqual((await readdir(archivos)).sort(), [existente, reciente, 'ajena'].sort());
});
