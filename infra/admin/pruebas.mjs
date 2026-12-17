import { strict as assert } from 'node:assert';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import { JSDOM } from 'jsdom';

const archivo = (nombre) => readFileSync(new URL(nombre, import.meta.url), 'utf8');
const origen = 'http://127.0.0.1:4175';
const ficha = {
  id: '3660b456-3d34-4567-8671-0ca93af6eabd', nombre: 'Taller', propietario: 'yo',
  estado: 'activo', descripcion: 'Service', categoria: 'talleres', ciudad: 'Rosario',
  provincia: 'Santa Fe', cobertura: 'local', zonas: ['Rosario', 'Funes'],
  whatsapp: '3415551234', instagram: '@taller', web: 'https://ejemplo.com/',
};

function completarFicha({ elements }) {
  elements.sede.value = ficha.ciudad;
  elements.provinciaSede.value = ficha.provincia;
  elements.categoria.value = ficha.categoria;
  elements.descripcion.value = ficha.descripcion;
}

async function abrir(admin, sesion = null, anuncios = []) {
  const dom = new JSDOM(archivo('index.html'), { url: origen, runScripts: 'outside-only' });
  const w = dom.window;
  const $ = (id) => w.document.getElementById(id);
  const llamadas = [];
  let pruebas = [];
  let lista = [];
  const respuesta = (data) => ({ throwOnError: async () => ({ data }) });
  const cliente = {
    storage: {from: () => ({
      createSignedUrls: async rutas => ({data: rutas.map(r => ({signedUrl:`https://ejemplo.com/${r}`}))}),
    })},
    auth: {
      getSession: async () => ({ data: { session: sesion } }),
      onAuthStateChange: (fn) => {
        w.notificar = fn;
      },
      signInWithPassword: async () => ({
        data: { user: { id: 'admin' }, session: { expires_in: 3600 } },
      }),
      signOut: async () => ({}),
    },
    functions: { invoke: async () => ({}) },
    rpc(nombre, args) {
      llamadas.push(nombre);
      switch (nombre) {
        case 'mi_sesion_esta_verificada':
          return respuesta(sesion.verificada);
        case 'verificar_codigo_de_ingreso':
          return respuesta(args.codigo === '123456' ? 'ok' : 'incorrecto');
        case 'soy_admin_promociones':
          return respuesta(admin);
        case 'administrar_promociones':
          return respuesta(lista);
        case 'banco_anuncios':
          assert.equal(args.propias, false);
          return respuesta(structuredClone(anuncios));
        case 'pruebas_ads':
          return respuesta(structuredClone(pruebas));
        case 'iniciar_prueba_ads': {
          const variante = id => ({ ...anuncios.find(a => a.id === id), impresiones:0, clics:0, alcance:0 });
          pruebas = [{id:'ab', marca:'Taller', inicio:new Date().toISOString(), estado:'activa',
            a:variante(args.a), b:variante(args.b)}];
          return respuesta('ab');
        }
        case 'finalizar_prueba_ads':
          assert.equal(args.prueba, 'ab');
          pruebas[0].estado = 'finalizada';
          return respuesta(null);
        case 'estadisticas_ads':
          return respuesta({
            inicio: args.desde, hoy: args.hasta, total: { impresiones: 42, alcance: 7, clics: 5 },
            diario: [], campanas: [],
          });
        case 'guardar_anuncio':
          anuncios.push({ ...args.datos, id: 'nuevo', solicitante: 'admin', estado: 'activo' });
          return respuesta('nuevo');
        case 'aprobar_anuncio':
          if (anuncios.find(a => a.id === args.anuncio).version !== args.version)
            return {throwOnError:async()=>{throw {code:'40001'};}};
          anuncios.find(a => a.id === args.anuncio).estado = 'activo';
          return respuesta(null);
        case 'rechazar_anuncio':
          assert.equal(args.version,anuncios.find(a => a.id === args.anuncio).version);
          Object.assign(anuncios.find(a => a.id === args.anuncio), {estado:'rechazado', motivo:args.motivo});
          return respuesta(null);
        case 'gestionar_anuncio': {
          const i = anuncios.findIndex((a) => a.id === args.anuncio);
          if (args.accion === 'quitar') anuncios.splice(i, 1);
          else
            anuncios[i].estado = {
              pausar: 'pausado',
              activar: 'activo',
            }[args.accion];
          return respuesta(null);
        }
        case 'editar_anuncio': {
          const a = anuncios.find(a => a.id === args.anuncio);
          if (args.version !== a.version) return { throwOnError: async () => { throw { code:'40001' }; } };
          Object.assign(a, args.datos, { version: a.version + 1 });
          return respuesta(null);
        }
        case 'configurar_promocion':
          lista = [{ ...args, id: args.publicacion }];
          return respuesta(null);
        case 'quitar_promocion':
          lista = [];
          return respuesta(null);
        default:
          throw Error(nombre);
      }
    },
    from(tabla) {
      const consulta = {
        select: () => consulta,
        is: () => consulta,
        order: () => consulta,
        limit: () => consulta,
        in: (_, ids) =>
          respuesta(
            [
              { id: 'admin', nombre_completo: 'Ana Pérez' },
              { id: 'a', nombre_completo: 'Marca' },
            ].filter((p) => ids.includes(p.id)),
          ),
        ...respuesta(
          tabla === 'publicaciones'
            ? [{ id: 'p', autor_id: 'a', texto: '<script>texto</script>' }]
            : [{ id: 'a', nombre_completo: 'Marca' }],
        ),
      };
      return consulta;
    },
  };
  w.supabase = { createClient: () => cliente };
  w.HTMLMediaElement.prototype.pause = () => {};
  w.HTMLDialogElement.prototype.showModal = function () { this.open = true; };
  w.HTMLDialogElement.prototype.close = function () { this.open = false; this.onclose?.(); };
  w.entorno = { origen };
  w.confirm = () => true;
  w.matchMedia = () => ({ addEventListener() {} });
  $('lateral').showModal = () => {
    $('lateral').open = true;
  };
  $('lateral').close = () => {
    $('lateral').open = false;
    $('lateral').onclose();
  };
  $('selector').close = () => {
    $('selector').open = false;
  };
  $('selector').showModal = () => {
    $('selector').open = true;
  };
  w.eval(archivo('banco.js'));
  w.eval(archivo('estadisticas.js'));
  w.eval(archivo('analisis.js'));
  w.eval(archivo('experimentos.js'));
  w.eval(archivo('anunciantes.js'));
  w.requestAnimationFrame = fn => setImmediate(fn);
  w.eval(archivo('admin.js'));
  assert.equal($('acceso').hidden, true);
  assert.equal($('restaurando').hidden, false);
  await new Promise((resolve) => setImmediate(resolve));
  assert.equal($('restaurando').hidden, true);
  assert.equal($('acceso').hidden, !$('panel').hidden);
  assert.equal($('entrar').disabled, false);
  const evento = { preventDefault() {} };
  return { w, $, llamadas, evento };
}

test('A/B: segunda variante, misma ficha, intercambio, doble envío y cierre manual', async t => {
  const base = { emprendimiento:ficha, marca:'Taller', enlace:'https://example.org', estado:'activo',
    texto:'Primera', id:'a', codigo:'MTYA-ADS-000001', version:1 };
  const anuncios = [base, {...base,id:'c',estado:'pausado'}, {...base,id:'d',enlace:null},
    {...base,id:'e',emprendimiento:{...ficha,id:'otra'}}];
  const {w,$,evento,llamadas} = await abrir(true,{user:{id:'admin'},verificada:true},anuncios);
  t.after(() => w.close());
  const ver = () => w.document.querySelector('#navegacion [data-vista="pruebas"]').onclick();
  await ver();
  const lista = $('lista-pruebas');
  lista.querySelector('.principal').click();
  assert.equal($('alta-ads').querySelector('select[name=ficha]').value,ficha.id);
  assert.equal(llamadas.includes('guardar_anuncio'),false);
  anuncios.push({...base,id:'b',codigo:'MTYA-ADS-000002',texto:'Segunda'});
  await $('actualizar').onclick(evento);
  await ver();
  const form = lista.querySelector('form');
  const {A,B} = form.elements;
  assert.equal(A.options.length,2);
  A.value='b';
  A.onchange();
  assert.equal(B.value,'a');
  await Promise.all([form.onsubmit(evento),form.onsubmit(evento)]);
  assert.equal(llamadas.filter(n=>n==='iniciar_prueba_ads').length,1);
  assert.match(lista.textContent,/Muestra insuficiente/);
  assert.equal(lista.querySelector('tbody td').textContent,'MTYA-ADS-000002');
  await lista.querySelector('.comparacion-ads button').onclick();
  assert.match(lista.textContent,/finalizada/);
  assert.ok(lista.querySelector('form'));
  await $('salir').onclick(evento);
  assert.equal(lista.textContent,'');
});

test('ni un código incorrecto ni una cuenta sin rol permiten consultar promociones', async (t) => {
  const { w, $, llamadas, evento } = await abrir(false);
  t.after(() => w.close());
  await $('ingreso').onsubmit(evento);
  $('codigo').value = '000000';
  await $('verificacion').onsubmit(evento);
  assert.deepEqual(llamadas, ['verificar_codigo_de_ingreso']);
  $('codigo').value = '123456';
  await $('verificacion').onsubmit(evento);
  assert.equal($('panel').hidden, true);
  assert.equal(llamadas.at(-1), 'soy_admin_promociones');
  assert.match($('estado').textContent, /no tiene permiso/);
});

test('alta, pausa, reactivación, baja y limpieza al salir', async (t) => {
  const { w, $, evento } = await abrir(true);
  t.after(() => w.close());
  await $('ingreso').onsubmit(evento);
  $('codigo').value = '123456';
  await $('verificacion').onsubmit(evento);
  assert.equal($('panel').hidden, false);
  assert.equal($('nombre').textContent, 'Ana Pérez');
  $('menu').onclick();
  assert.ok($('lateral').contains($('salir')));
  w.document.querySelector('[data-vista="campanas"]').onclick();
  assert.ok($('escritorio').contains($('salir')));
  assert.equal($('muro').hidden, false);
  $('nueva').onclick();
  await $('resultados').querySelector('button').onclick(evento);
  assert.equal($('elegida').querySelector('script'), null);
  $('marca').value = 'Taller';
  await $('aprobar').onsubmit(evento);
  for (const estado of ['Activa', 'Pausada']) {
    assert.ok($('campanas').textContent.includes(estado));
    if (estado === 'Pausada') {
      await $('campanas').querySelector('.editar-ads').onclick(evento);
      assert.equal($('marca').value, 'Taller');
      $('marca').value = 'Taller Norte';
      await $('aprobar').onsubmit(evento);
      assert.match($('campanas').textContent, /Taller NortePausada/);
    }
    await $('campanas').querySelector('button').onclick(evento);
  }
  assert.ok($('campanas').textContent.includes('Activa'));
  await $('campanas').querySelector('.quitar').onclick(evento);
  assert.equal($('campanas').querySelector('article'), null);
  await $('salir').onclick(evento);
  assert.equal($('nombre').textContent, '');
  assert.equal($('panel').hidden, true);
  assert.equal($('resultados').textContent, '');
});

test('al reabrir verifica la sesión y el rol; salir en otra pestaña limpia el panel', async (t) => {
  const { w, $, llamadas } = await abrir(true, { user: { id: 'admin' }, verificada: true });
  t.after(() => w.close());
  assert.deepEqual(llamadas, [
    'mi_sesion_esta_verificada',
    'soy_admin_promociones',
    'administrar_promociones',
    'banco_anuncios',
  ]);
  assert.equal($('panel').hidden, false);
  w.notificar('SIGNED_OUT', null);
  assert.equal($('panel').hidden, true);
  assert.equal($('nombre').textContent, '');
  assert.equal($('banco').textContent, '');
});

test('editar desde campañas conserva pausa, archivos elegidos, estadísticas y borrador de alta', async t => {
  const anuncio = { id:'a', marca:'Taller', estado:'activo', texto:'Original', fotos:['uno.jpg','dos.jpg'],
    logo:'logo.jpg', video:'video.mp4', ciudad:'Rosario', provincia:'Santa Fe', inicio:'2026-01-01',
    fin:'2027-01-01', enlace:'https://ejemplo.com/', clics:12, version:1, emprendimiento: ficha };
  const { w, $, evento } = await abrir(true, {user:{id:'admin'}, verificada:true}, [anuncio]);
  t.after(() => w.close());
  const buscar = selector => $('banco').querySelector(selector);
  buscar('.creacion input[name=marca]').value = 'Mi borrador';
  assert.equal(buscar('.publicaciones [role=switch]').getAttribute('aria-checked'), 'true');
  await buscar('.publicaciones [role=switch]').onclick();
  assert.equal(buscar('.panel-campanas [role=switch]').getAttribute('aria-checked'), 'false');
  w.document.querySelector('#navegacion [data-vista=campanas]').click();
  await buscar('.panel-campanas .editar-ads').onclick();
  const form = buscar('.editor-ads form');
  for (const campo of ['marca','texto','ciudad','provincia','inicio','fin','enlace'])
    assert.equal(form.elements[campo].value, anuncio[campo]);
  form.elements.texto.value = 'Editado';
  assert.equal(form.elements.ficha.value, ficha.id);
  assert.equal(form.elements.zonas.value, 'Rosario, Funes');
  form.elements.cobertura.value = 'provincial';
  form.elements.cobertura.onchange();
  await form.onsubmit(evento);
  await form.onsubmit(evento);
  form.querySelectorAll('.medios-actuales button')[1].click();
  await form.onsubmit(evento);
  await form.onsubmit(evento);
  assert.equal(form.querySelector('.galeria-ads img').src, 'https://ejemplo.com/dos.jpg');
  assert.equal(anuncio.texto,'Original');
  await form.onsubmit(evento);
  assert.equal(anuncio.texto,'Editado');
  assert.equal(anuncio.emprendimiento.id, ficha.id);
  assert.equal(anuncio.emprendimiento.provincia, 'Santa Fe');
  assert.equal(anuncio.emprendimiento.cobertura, 'provincial');
  assert.equal(anuncio.emprendimiento.zonas.length, 0);
  assert.equal(anuncio.emprendimiento.propietario, undefined);
  assert.equal(anuncio.estado,'pausado');
  assert.equal(anuncio.clics,12);
  assert.deepEqual([...anuncio.fotos],['dos.jpg']);
  assert.equal(anuncio.logo,'logo.jpg');
  assert.equal(anuncio.video,'video.mp4');
  assert.equal(buscar('.creacion input[name=marca]').value,'Mi borrador');
  await buscar('.publicaciones .editar-ads').onclick();
  const segunda = buscar('.editor-ads form');
  anuncio.version++;
  segunda.elements.texto.value = 'Otro cambio';
  for (let i=0; i<5; i++) await segunda.onsubmit(evento);
  assert.equal(anuncio.texto,'Editado');
  assert.match(buscar('.estado-banco').textContent,/otra sesión/);
  buscar('.editor-ads > .barra button').click();
  assert.ok(buscar('.editor-ads').hidden);
});

test('el ojo muestra la pieza guardada y la papelera solo borra el ID confirmado', async t => {
  const anuncios = ['00001A', '00001B'].map(codigo => ({
    id: codigo, codigo: `MTYA-ADS-${codigo}`, marca: 'Taller', estado: 'activo',
    impresiones: codigo === '00001B' ? 12500 : 0, clics: codigo === '00001B' ? 35 : 0,
    texto: `Oferta ${codigo}`, fotos: [`${codigo}.jpg`],
  }));
  const { w, $ } = await abrir(true, {user:{id:'admin'}, verificada:true}, anuncios);
  t.after(() => w.close());
  const tabla = $('banco').querySelector('.publicaciones table');
  assert.deepEqual([...tabla.rows[0].cells].map(c => c.textContent),
    ['ID','Título','Impresiones','Clicks','Editar','Previsualizar','Switch','Borrar']);
  assert.deepEqual([...tabla.querySelectorAll('td[data-indicador]')].map(c => c.textContent),
    ['0','0','12.500','35']);
  const fila = tabla.rows[2];
  assert.equal(fila.cells[0].textContent, 'MTYA-ADS-00001B');
  await fila.querySelector('.ojo-ads').onclick();
  const dialogo = $('banco').querySelector('.previa-banco');
  assert.ok(dialogo.open);
  assert.match(dialogo.querySelector('.texto-ads').textContent, /Oferta 00001B/);
  assert.match(dialogo.querySelector('img').src, /00001B.jpg$/);
  dialogo.querySelector('button').click();
  assert.ok(!dialogo.isConnected);
  const borrar = fila.querySelector('.papelera-ads');
  w.confirm = mensaje => { assert.match(mensaje, /Taller.*MTYA-ADS-00001B/); return false; };
  await borrar.onclick();
  assert.equal(anuncios.length, 2);
  w.confirm = () => true;
  await borrar.onclick();
  assert.deepEqual(anuncios.map(a => a.id), ['00001A']);
  assert.doesNotMatch($('banco').textContent, /MTYA-ADS-00001B/);
});

test('agrupa por ID, distingue homónimos, revisa cobertura y reutiliza fichas desde ADMIN', async t => {
  const base = { marca: 'Taller', estado: 'pendiente', solicitante: 'yo', emprendimiento: ficha,
    impresiones: 15, alcance: 7, clics: 3 };
  const anuncios = [{ ...base, id: 'a' }, { ...base, id: 'b', marca: 'Otra marca' },
    { ...base, id: 'c', emprendimiento: { ...ficha, id: 'otra', provincia:'Córdoba', ciudad:'Córdoba', estado:'pendiente' } }];
  const { w, $, evento } = await abrir(true, {user:{id:'admin'}, verificada:true}, anuncios);
  t.after(() => w.close());
  const panel = $('banco').querySelector('.panel-anunciantes');
  w.document.querySelector('#navegacion [data-vista="anunciantes"]').click();
  const filas = panel.querySelectorAll('tbody tr');
  assert.equal(filas.length, 2);
  assert.ok(!panel.textContent.includes(ficha.id));
  const buscar = panel.querySelector('input');
  buscar.value = 'cordoba';
  buscar.oninput();
  assert.ok(filas[0].hidden && !filas[1].hidden);
  const estado = panel.querySelector('[aria-label="Estado"]');
  estado.value = 'activo';
  estado.onchange();
  assert.ok(panel.querySelector('table').hidden);
  buscar.value = '';
  buscar.oninput();
  assert.ok(!filas[0].hidden && filas[1].hidden);
  filas[0].querySelector('button').click();
  const detalle = panel.querySelector('dialog');
  assert.ok(detalle.open);
  assert.match(detalle.textContent,/Local · Rosario, Funes/);
  assert.deepEqual([...detalle.querySelectorAll('.an-metricas dd')].map(d=>d.textContent),['30','14','6','20%']);
  assert.equal(detalle.querySelectorAll('.an-pieza').length,2);
  detalle.close();
  assert.match($('banco').querySelector('.publicaciones').textContent, /Cobertura local: Rosario, Funes/);
  $('crear-anunciante').click();
  assert.equal($('alta-ads').hidden, false);
  const form = panel.parentElement.querySelector('.creacion form');
  const c = form.elements;
  assert.equal(c.ficha.options.length, 3);
  c.ficha.value = ficha.id;
  c.ficha.onchange();
  assert.equal(c.marca.value, ficha.nombre);
  assert.equal(c.instagram.value, ficha.instagram);
  assert.ok(c.marca.matches(':disabled'));
  c.texto.value = 'Prueba';
  for (let i=0; i<5; i++) await form.onsubmit(evento);
  assert.equal(anuncios.at(-1).emprendimiento.id, ficha.id);
  assert.equal(c.ficha.value, '');
  assert.ok(!c.marca.matches(':disabled'));
  panel.querySelector('button').click();
  completarFicha(form);
  c.marca.value = 'Regional';
  c.cobertura.value = 'regional';
  c.cobertura.onchange();
  c.region[0].checked = true;
  await form.onsubmit(evento);
  assert.match(form.querySelector('.error-paso').textContent, /dos provincias/);
  c.region[1].checked = true;
  c.texto.value = 'Prueba';
  for (let i=0; i<5; i++) await form.onsubmit(evento);
  const enviado = anuncios.at(-1).emprendimiento;
  assert.equal(enviado.id, undefined);
  assert.deepEqual([...enviado.zonas], ['Buenos Aires', 'CABA']);
  assert.equal(c.ficha.value, '');
  assert.ok(form.querySelector('.region').hidden);
});

test('revisar, gestionar campañas, consultar resultados y publicar desde ADMIN', async (t) => {
  const solicitud = {
    marca: 'Moto',
    version: 1,
    solicitante: 'a',
    estado: 'pendiente',
    texto: '<img>',
    enlace: 'javascript:alert(1)',
    impresiones: 42,
    alcance: 8,
    clics: 5,
  };
  const anuncios = [
    { ...solicitud, id: 'a' },
    { ...solicitud, id: 'b' },
  ];
  const { w, $, evento } = await abrir(true, { user: { id: 'admin' }, verificada: true }, anuncios);
  t.after(() => w.close());
  const ver = (vista) => w.document.querySelector(`#navegacion [data-vista="${vista}"]`).click();
  const buscar = (selector) => $('banco').querySelector(selector);
  assert.match(buscar('.panel-resumen').textContent, /2Solicitudes pendientes/);
  ver('banco');
  assert.equal(buscar('.publicaciones img, .publicaciones a'), null);
  anuncios[0].version++;
  await buscar('.publicaciones .principal').onclick();
  assert.equal(anuncios[0].estado,'pendiente');
  assert.match(buscar('.estado-banco').textContent,/última versión/);
  await $('actualizar').onclick(evento);
  assert.match(buscar('.publicaciones').textContent,/Reenviada · versión 2/);
  await buscar('.publicaciones .principal').onclick();
  await buscar('.publicaciones .quitar').onclick();
  const rechazo = buscar('.rechazo-ads form');
  const motivo = rechazo.querySelector('textarea');
  motivo.value = '     ';
  await rechazo.onsubmit(evento);
  assert.equal(anuncios[1].estado, 'pendiente');
  motivo.value = '  Corregí la foto <img>  ';
  await rechazo.onsubmit(evento);
  assert.equal(anuncios[1].motivo, 'Corregí la foto <img>');
  assert.equal(buscar('.tabla-ads img'), null);
  assert.equal(anuncios[1].estado, 'rechazado');
  ver('anunciantes');
  assert.equal(buscar('.panel-anunciantes a').pathname, '/solicitar.html');
  assert.equal(buscar('.an-tabla tbody tr').cells[3].textContent,'2');
  buscar('.an-marca').click();
  await buscar('.an-ficha .an-pieza button').onclick();
  assert.ok(buscar('.previa-banco').open);
  buscar('.previa-banco').close();
  buscar('.an-ficha').close();
  await buscar('.an-tabla .an-acciones button:last-child').onclick();
  assert.equal($('banco').dataset.vista,'banco');
  assert.equal(buscar('.editor-ads form').elements.marca.value,'Moto');
  buscar('.editor-ads > .barra button').click();
  ver('estadisticas');
  await new Promise(resolve => setImmediate(resolve));
  assert.equal($('informe-ads').querySelectorAll('dd')[1].textContent, '7');
  assert.match(
    buscar('.panel-estadisticas').textContent,
    /42 impresiones · 8 de alcance diario acumulado · 5 clics/,
  );
  ver('campanas');
  for (const estado of ['pausado', 'activo']) {
    await buscar('.panel-campanas [role=switch]').onclick();
    assert.equal(anuncios[0].estado, estado);
  }
  await buscar('.panel-campanas .quitar').onclick();
  assert.equal(buscar('.panel-campanas tbody tr'), null);
  ver('banco');
  assert.ok($('crear-publicacion').parentElement.contains($('actualizar')));
  assert.equal(buscar('.creacion summary'), null);
  assert.ok($('alta-ads').hidden);
  $('crear-publicacion').click();
  assert.equal($('alta-ads').hidden, false);
  const form = buscar('form');
  form.elements.marca.value = 'Tienda';
  $('crear-publicacion').click();
  ver('campanas');
  assert.ok($('crear-publicacion').hidden);
  ver('banco');
  assert.equal($('crear-publicacion').hidden, false);
  $('crear-publicacion').click();
  assert.equal(form.elements.marca.value, 'Tienda');
  completarFicha(form);
  form.elements.cobertura.value = 'nacional';
  form.elements.cobertura.onchange();
  await form.onsubmit(evento);
  form.elements.texto.value = 'Nuevo anuncio';
  form.elements.enlace.value = 'https://ejemplo.com/';
  await form.onsubmit(evento);
  await form.onsubmit(evento);
  form.elements.inicio.value = '2026-12-20';
  form.elements.fin.value = '2026-12-19';
  await form.onsubmit(evento);
  assert.match(buscar('.error-paso').textContent, /anterior/);
  form.elements.inicio.value = form.elements.fin.value = '';
  await form.onsubmit(evento);
  assert.equal(buscar('.cta-ads').href, 'https://ejemplo.com/');
  buscar('.acciones-ads button').click();
  assert.equal(buscar('.acciones-ads button').getAttribute('aria-pressed'), 'true');
  buscar('.datos-ads button').click();
  assert.equal(form.elements.texto.value, 'Nuevo anuncio');
  assert.equal(buscar('.muestra'), null);
  assert.equal(anuncios.some(a => a.marca === 'Tienda'), false);
  for (let i=0; i<4; i++) await form.onsubmit(evento);
  await form.onsubmit(evento);
  assert.match(buscar('.panel-campanas').textContent, /Tiendaactivo/);
  assert.equal(anuncios.at(-1).emprendimiento.nombre, 'Tienda');
  assert.equal(anuncios.at(-1).emprendimiento.cobertura, 'nacional');
  assert.equal(anuncios.at(-1).emprendimiento.zonas.length, 0);
  assert.ok($('alta-ads').hidden);
  anuncios.at(-1).inicio = '2099-01-01';
  await $('actualizar').onclick(evento);
  assert.match(buscar('.panel-campanas').textContent, /Tiendaprogramado/);
});

test('solicitante: validar antes de subir, limpiar cargas parciales y ocultar métricas y terceros', async (t) => {
  const { window: w } = new JSDOM('<main></main>', { url: origen, runScripts: 'outside-only' });
  t.after(() => w.close());
  w.eval(archivo('banco.js'));
  const contenedor = w.document.querySelector('main');
  const subidos = [],
    descartados = [],
    guardados = [];
  let fallo = true;
  const cliente = {
    storage: {
      from(bucket) {
        assert.equal(bucket, 'ads');
        return {
          upload: async (ruta) => {
            if (fallo && subidos.length) return { error: { statusCode: '403' } };
            subidos.push(ruta);
            return {};
          },
          remove: async (rutas) => {
            descartados.push(...rutas);
            return { data: rutas };
          },
        };
      },
    },
    rpc(nombre, args) {
      return {
        throwOnError: async () => {
          if (nombre === 'guardar_anuncio') {
            guardados.push(args.datos);
            return { data: 'id' };
          }
          return {
            data: [
              { marca: 'Ajena', solicitante: 'otro', emprendimiento: { ...ficha, nombre:'Ajena', propietario:'otro' } },
              ...guardados.map((datos) => ({
                ...datos,
                solicitante: 'yo',
                estado: 'pendiente',
                impresiones: 9876,
              })),
            ],
          };
        },
      };
    },
  };
  const banco = w.crearBanco({ cliente, cuenta: 'yo', contenedor, admin: false });
  await banco.cargar();
  const form = contenedor.querySelector('form');
  completarFicha(form);
  form.elements.marca.value = 'Marca propia';
  form.elements.texto.value = 'Texto';
  const foto = new w.File(['foto'], 'foto.png', { type: 'image/png' });
  const fotos = Array(11).fill(foto);
  Object.defineProperty(form.elements.fotos, 'files', { value: fotos });
  const enviar = () => form.onsubmit({ preventDefault() {} });
  w.requestAnimationFrame = fn => setImmediate(fn);
  w.URL.createObjectURL = () => 'blob:prueba';
  const liberados = [];
  w.URL.revokeObjectURL = url => liberados.push(url);
  await enviar();
  await enviar();
  await enviar();
  assert.match(form.querySelector('.error-paso').textContent, /hasta 10 fotos/);
  assert.equal(subidos.length, 0);
  fotos.length = 2;
  await enviar();
  await enviar();
  assert.equal(form.querySelectorAll('.galeria-ads img').length, 2);
  assert.equal(subidos.length, 0);
  assert.equal(guardados.length, 0);
  await enviar();
  assert.match(contenedor.textContent, /Sin permiso/);
  assert.equal(guardados.length, 0);
  assert.equal(subidos.length, 1);
  assert.deepEqual(descartados, subidos);
  fallo = false;
  await enviar();
  assert.equal(guardados.length, 1);
  assert.deepEqual(structuredClone(guardados[0].emprendimiento), {
    nombre: 'Marca propia', descripcion: 'Service', categoria: 'talleres', ciudad: 'Rosario',
    provincia: 'Santa Fe', cobertura: 'local', zonas: ['Rosario'], whatsapp: '', instagram: '', web: '',
  });
  assert.equal(liberados.length, 2);
  assert.deepEqual([...guardados[0].fotos], subidos.slice(1));
  assert.match(subidos[1], /^yo\/[a-f0-9-]{36}\.png$/);
  assert.match(contenedor.textContent, /Marca propiapendiente/);
  assert.doesNotMatch(contenedor.textContent, /Ajena|9876|Aprobar/);
  banco.destruir();
  assert.equal(contenedor.textContent, '');
});

test('solicitante: reutiliza fichas propias sin poder modificar la ficha aprobada', async t => {
  const { window: w } = new JSDOM('<div id="banco"></div>', { url: origen, runScripts: 'outside-only', pretendToBeVisual: true });
  t.after(() => w.close());
  w.eval(archivo('banco.js'));
  const propia = { id: 'p', solicitante: 'yo', estado: 'pendiente', marca: ficha.nombre,
    texto: 'Solicitud', emprendimiento: ficha };
  const cliente = { rpc: () => ({ throwOnError: async () => ({ data: [propia] }) }) };
  const contenedor = w.document.getElementById('banco');
  const banco = w.crearBanco({ cliente, cuenta: 'yo', contenedor, admin: false });
  await banco.cargar();
  assert.equal(contenedor.querySelector('select').options[1].value, ficha.id);
  assert.equal(contenedor.querySelector('.publicaciones button'), null);
  const form = contenedor.querySelector('.creacion form');
  form.elements.ficha.value = ficha.id;
  form.elements.ficha.onchange();
  assert.equal(form.elements.marca.value, ficha.nombre);
  assert.equal(form.elements.categoria.matches(':disabled'), true);
});

test('reenvío conserva ID y archivos, respeta la ficha y vuelve a revisión', async t => {
  const { window:w } = new JSDOM('<div id="banco"></div>', {url:origen, runScripts:'outside-only', pretendToBeVisual:true});
  t.after(() => w.close());
  w.eval(archivo('banco.js'));
  const propia = {id:'p',codigo:'MTYA-ADS-000016',version:3,solicitante:'yo',estado:'rechazado',
    marca:ficha.nombre,texto:'Anterior',motivo:'Revisá el texto <img>',emprendimiento:ficha,fotos:['yo/foto.jpg']};
  let enviado;
  const cliente = {
    storage:{from:()=>({createSignedUrls:async()=>({data:[{signedUrl:'https://example.org/foto.jpg'}]})})},
    rpc:(nombre,args)=>({throwOnError:async()=>{
      if (nombre === 'reenviar_anuncio') {
        enviado = args;
        propia.estado = 'pendiente';
        propia.motivo = null;
      }
      return {data:[propia]};
    }}),
  };
  const contenedor = w.document.getElementById('banco');
  const banco = w.crearBanco({cliente,cuenta:'yo',contenedor,admin:false});
  await banco.cargar();
  const buscar = selector => contenedor.querySelector(selector);
  assert.equal(buscar('.motivo-ads img'),null);
  await buscar('.publicaciones button').onclick();
  const form = buscar('.editor-ads form');
  assert.ok(form.elements.marca.matches(':disabled'));
  form.elements.texto.value = 'Texto corregido';
  for (let i=0;i<4;i++) await form.onsubmit({preventDefault(){}});
  assert.equal(enviado,undefined);
  assert.equal(form.querySelector('.principal').textContent,'Reenviar a revisión');
  await form.onsubmit({preventDefault(){}});
  assert.equal(enviado.anuncio,'p');
  assert.equal(enviado.version,3);
  assert.equal(enviado.datos.texto,'Texto corregido');
  assert.deepEqual([...enviado.datos.fotos],['yo/foto.jpg']);
  assert.deepEqual({...enviado.datos.emprendimiento},{id:ficha.id});
  assert.equal(buscar('.publicaciones button'),null);
  assert.match(buscar('.publicaciones').textContent,/pendiente/);
});

test('recargar no salta el código ni recupera permisos revocados', async (t) => {
  for (const verificada of [false, true]) {
    const { w, $, llamadas } = await abrir(false, { user: { id: 'admin' }, verificada });
    t.after(() => w.close());
    assert.equal($('panel').hidden, true);
    assert.equal($('verificacion').hidden, verificada);
    assert.ok(!llamadas.includes('administrar_promociones'));
  }
});
