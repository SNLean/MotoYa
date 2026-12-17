/* global entorno */
(() => {
  'use strict';
  const $ = (id) => document.getElementById(id);
  if (typeof entorno === 'undefined' || location.origin !== entorno.origen || !window.supabase || !window.crearBanco) {
    $('restaurando').hidden = true;
    $('estado').textContent = 'No se pudo verificar el entorno del panel.';
    return;
  }
  const storageKey = `motoya-admin-${entorno.produccion ? 'prod' : 'dev'}`;
  const cliente = window.supabase.createClient(entorno.url, entorno.clave, {
    auth: { storageKey, persistSession: true, detectSessionInUrl: false, autoRefreshToken: true },
  });
  $('entorno').textContent = entorno.produccion ? 'Administración' : 'Desarrollo';
  let originales = [];
  let promociones = [];
  let seleccion;
  let editando;
  let ocupado = false;
  let generacion = 0;
  let cuenta;
  let banco;

  const lateral = $('lateral');
  $('menu').onclick = () => {
    lateral.append($('navegacion'));
    lateral.showModal();
  };
  lateral.onclose = () => $('escritorio').append($('navegacion'));
  $('cerrarMenu').onclick = () => lateral.close();
  const vistas = document.querySelectorAll('#navegacion [data-vista]');
  const analisis = window.crearAnalisis(cliente, salir);
  const pruebas = window.crearExperimentos(cliente, salir);
  function mostrarInformes(vista) {
    return Promise.all([analisis.mostrar(vista, banco), pruebas.mostrar(vista, banco)]);
  }
  function navegar(destino) {
    for (const video of $('banco').querySelectorAll('video')) video.pause();
    for (const boton of vistas) {
      if (boton === destino) boton.setAttribute('aria-current', 'page');
      else boton.removeAttribute('aria-current');
    }
    $('banco').dataset.vista = destino.dataset.vista;
    $('crear-publicacion').hidden = destino.dataset.vista !== 'banco';
    $('crear-anunciante').hidden = destino.dataset.vista !== 'anunciantes';
    if (destino.dataset.vista === 'anunciantes') banco?.cargarLogos();
    $('muro').hidden = destino.dataset.vista !== 'campanas';
    $('promociones').textContent = destino.textContent;
    if (lateral.open) lateral.close();
    $('promociones').focus();
    return mostrarInformes(destino.dataset.vista);
  }
  for (const boton of vistas) boton.onclick = () => navegar(boton);
  $('crear-anunciante').onclick = () => banco.crearConFicha('');
  window.matchMedia('(max-width: 800px)').addEventListener('change', () => {
    if (lateral.open) lateral.close();
  });

  function nodo(tipo, texto, clase) {
    const el = document.createElement(tipo);
    if (texto !== undefined) el.textContent = texto;
    if (clase) el.className = clase;
    return el;
  }

  function limpiarPanel() {
    generacion++;
    analisis.limpiar();
    pruebas.mostrar(null, null);
    banco?.destruir();
    banco = undefined;
    $('selector').close();
    if (lateral.open) lateral.close();
    $('panel').hidden = $('menu').hidden = $('cancelar').hidden = $('verificacion').hidden = true;
    cuenta = undefined;
    $('inicial').textContent = $('nombre').textContent = '';
    $('acceso').hidden = $('ingreso').hidden = false;
    originales = [];
    promociones = [];
    seleccion = undefined;
    for (const id of ['resultados', 'elegida', 'campanas', 'totales', 'estado', 'aviso'])
      $(id).replaceChildren();
    document.querySelectorAll('input').forEach((input) => {
      input.value = '';
    });
  }

  async function salir() {
    limpiarPanel();
    try {
      const { error } = await cliente.auth.signOut({ scope: 'local' });
      if (error) throw error;
    } catch {
      // Si no hay red, no recuperar la sesión al volver a abrir este navegador.
      localStorage.removeItem(storageKey);
      location.reload();
    }
  }

  function ejecutar(accion) {
    return async (event) => {
      event?.preventDefault();
      if (ocupado) return;
      ocupado = true;
      const actual = generacion;
      const estado = $($('selector').open ? 'aviso' : 'estado');
      estado.textContent = '';
      const botones = document.querySelectorAll('button:not(#banco button)');
      botones.forEach((b) => {
        b.disabled = true;
      });
      try {
        await accion();
      } catch (error) {
        if (actual !== generacion) return;
        if (error.code === '42501' || error.code === 'PGRST303' || error.status === 401) {
          await salir();
          $('estado').textContent = 'Sin acceso. Verificá tu cuenta y volvé a iniciar sesión.';
        } else {
          $($('selector').open ? 'aviso' : 'estado').textContent =
            error.code === '23505'
              ? 'La cuenta o la marca ya tienen otra vinculación activa.'
              : error instanceof Aviso
                ? error.message
                : 'No pudimos completar la operación. Revisá tu conexión y reintentá.';
        }
      } finally {
        ocupado = false;
        botones.forEach((b) => {
          b.disabled = false;
        });
      }
    };
  }
  class Aviso extends Error {}

  async function pedirCodigo() {
    const { error } = await cliente.functions.invoke('mandar-codigo', { method: 'POST' });
    if (error)
      throw new Aviso(
        error.context?.status === 429
          ? 'Alcanzaste el límite de envíos. Volvé a probar más tarde.'
          : 'No pudimos enviar el código. Probá con «Enviar otro código».',
      );
    $('codigo').value = '';
    $('codigo').focus();
    $('estado').textContent = 'Código enviado. Usá el último que recibiste.';
  }

  $('ingreso').onsubmit = ejecutar(async () => {
    const password = $('clave').value;
    $('clave').value = '';
    const { data, error } = await cliente.auth.signInWithPassword({
      email: $('correo').value.trim(),
      password,
    });
    if (error || !data.session)
      throw new Aviso('No se pudo iniciar sesión. Revisá el correo y la contraseña.');
    mostrarVerificacion(data.user.id);
    await pedirCodigo();
  });
  function mostrarVerificacion(id) {
    cuenta = id;
    $('acceso').hidden = false;
    $('ingreso').hidden = true;
    $('verificacion').hidden = $('cancelar').hidden = false;
  }
  $('reenviar').onclick = ejecutar(pedirCodigo);
  $('salir').onclick = ejecutar(salir);
  $('cancelar').onclick = ejecutar(salir);
  $('verificacion').onsubmit = ejecutar(async () => {
    const codigo = $('codigo').value;
    $('codigo').value = '';
    const actual = generacion;
    const { data } = await cliente.rpc('verificar_codigo_de_ingreso', { codigo }).throwOnError();
    if (data !== 'ok') throw new Aviso('Código incorrecto o vencido. Revisalo o pedí otro.');
    if (actual === generacion) await abrirPanel();
  });

  async function abrirPanel() {
    const actual = generacion;
    const permiso = await cliente.rpc('soy_admin_promociones').throwOnError();
    if (actual !== generacion) return;
    if (permiso.data !== true) {
      await salir();
      $('estado').textContent = 'Esta cuenta no tiene permiso para administrar promociones.';
      return;
    }
    $('restaurando').hidden = $('acceso').hidden = $('cancelar').hidden = true;
    $('panel').hidden = $('menu').hidden = false;
    banco = window.crearBanco({ cliente, cuenta, contenedor: $('banco'), admin: true, crear: $('crear-publicacion') });
    navegar(vistas[0]);
    await cargar();
  }

  cliente.auth.onAuthStateChange((evento, sesion) => {
    if (evento === 'SIGNED_OUT' && cuenta) limpiarPanel();
    if (evento === 'SIGNED_IN' && cuenta && sesion?.user.id !== cuenta) location.reload();
  });

  void ejecutar(async () => {
    const actual = generacion;
    const { data: { session }, error } = await cliente.auth.getSession();
    if (error) throw error;
    if (!session || actual !== generacion) return;
    cuenta = session.user.id;
    const { data: verificada } = await cliente.rpc('mi_sesion_esta_verificada').throwOnError();
    if (actual !== generacion) return;
    if (!verificada) {
      mostrarVerificacion(session.user.id);
      return;
    }
    await abrirPanel();
  })().finally(() => {
    $('restaurando').hidden = true;
    $('acceso').hidden = !$('panel').hidden;
  });

  async function cargar() {
    const actual = generacion;
    const { data: lista } = await cliente.rpc('administrar_promociones').throwOnError();
    const columnas = 'id,autor_id,texto,fotos,creada_en';
    const { data: posts } = await cliente
      .from('publicaciones')
      .select(columnas)
      .is('repost_de', null)
      .order('creada_en', { ascending: false })
      .limit(200)
      .throwOnError();
    const pendientes = lista
      .filter((p) => !posts.some((post) => post.id === p.id))
      .map((p) => p.id);
    for (let i = 0; i < pendientes.length; i += 50) {
      const { data } = await cliente
        .from('publicaciones')
        .select(columnas)
        .in('id', pendientes.slice(i, i + 50))
        .throwOnError();
      posts.push(...data);
    }
    const ids = [...new Set([cuenta, ...posts.map((p) => p.autor_id)])];
    const nombres = new Map();
    for (let i = 0; i < ids.length; i += 50) {
      const { data } = await cliente
        .from('perfiles_publicos')
        .select('id,nombre_completo')
        .in('id', ids.slice(i, i + 50))
        .throwOnError();
      for (const perfil of data) nombres.set(perfil.id, perfil.nombre_completo);
    }
    if (actual !== generacion) return;
    const nombre = nombres.get(cuenta)?.trim() || 'Administrador';
    $('nombre').textContent = nombre;
    $('inicial').textContent = nombre.charAt(0).toLocaleUpperCase('es-AR');
    promociones = lista;
    originales = posts.map((p) => ({
      ...p,
      autor: nombres.get(p.autor_id) ?? 'Perfil no disponible',
    }));
    const activas = lista.filter((p) => p.activa).length;
    $('totales').textContent = `${activas} activas · ${lista.length - activas} pausadas`;
    $('campanas').replaceChildren(...lista.map(campana));
    if (!lista.length)
      $('campanas').append(
        nodo('p', 'Todavía no hay promociones. Elegí una publicación del Muro para empezar.'),
      );
    await banco.cargar(lista.map(p => ({
      ...p, original: originales.find(o => o.id === p.id), editar: () => editarOriginal(p),
    })));
  }
  $('actualizar').onclick = ejecutar(async () => {
    const actual = generacion;
    await cargar();
    if (actual === generacion) await mostrarInformes($('banco').dataset.vista);
  });

  function resumen(post) {
    const fila = nodo('div', undefined, 'resumen');
    if (!post) return nodo('p', 'Publicación no disponible.');
    const cuerpo = nodo('div');
    cuerpo.append(
      nodo('strong', post.autor),
      nodo('p', post.texto),
      nodo(
        'small',
        new Date(post.creada_en).toLocaleDateString('es-AR') +
          (post.fotos?.length ? ` · ${post.fotos.length} fotos` : ''),
      ),
    );
    fila.append(cuerpo);
    return fila;
  }
  function boton(texto, accion, clase) {
    const b = nodo('button', texto, clase);
    b.onclick = ejecutar(accion);
    return b;
  }
  async function cambiar(id, marca, activa) {
    if (marca) {
      await cliente.rpc('configurar_promocion', { publicacion: id, marca, activa }).throwOnError();
    } else {
      await cliente.rpc('quitar_promocion', { publicacion: id }).throwOnError();
    }
    $('selector').close();
    try {
      await cargar();
    } catch (error) {
      if (error.code === '42501') throw error;
      throw new Aviso('Cambio guardado. Tocá Actualizar para volver a cargar la lista.');
    }
  }
  function editarOriginal(p) {
    editando = p;
    seleccion = p.id;
    $('titulo').textContent = 'Editar promoción';
    $('elegida').replaceChildren(resumen(originales.find(o => o.id === p.id)));
    $('marca').value = p.marca;
    $('buscador').hidden = $('volver').hidden = true;
    $('aprobar').hidden = false;
    $('aprobar').querySelector('.principal').textContent = 'Guardar cambios';
    $('aviso').textContent = '';
    $('selector').showModal();
    $('marca').focus();
  }
  function campana(p) {
    const articulo = nodo('article');
    const info = nodo('div');
    info.append(
      nodo('h3', p.marca),
      nodo('strong', p.activa ? 'Activa' : 'Pausada', p.activa ? 'activa' : ''),
      resumen(originales.find((o) => o.id === p.id)),
    );
    const acciones = nodo('div', undefined, 'barra');
    acciones.append(
      window.interruptorCampana(p.marca, p.activa, ejecutar(() => cambiar(p.id, p.marca, !p.activa))),
      boton('Editar', () => editarOriginal(p), 'editar-ads'),
      boton(
        'Quitar',
        async () => {
          if (
            confirm(
              `¿Quitar la promoción de ${p.marca} y sus estadísticas? La publicación seguirá en el Muro.`,
            )
          )
            await cambiar(p.id);
        },
        'quitar',
      ),
    );
    articulo.append(
      info,
      acciones,
      nodo(
        'p',
        `${p.impresiones} impresiones · ${p.alcance} de alcance diario acumulado · ${p.clics} clics`,
        'metricas',
      ),
    );
    return articulo;
  }
  function buscar() {
    const filtro = $('buscar').value.trim().toLocaleLowerCase('es-AR');
    const disponibles = originales.filter(
      (o) =>
        !promociones.some((p) => p.id === o.id) &&
        `${o.autor} ${o.texto}`.toLocaleLowerCase('es-AR').includes(filtro),
    );
    $('resultados').replaceChildren(
      ...disponibles.map((post) => {
        const fila = nodo('div', undefined, 'resultado');
        fila.append(
          resumen(post),
          boton('Elegir', async () => {
            seleccion = post.id;
            $('elegida').replaceChildren(resumen(post));
            $('marca').value = '';
            $('buscador').hidden = true;
            $('aprobar').hidden = false;
            $('marca').focus();
            if (post.fotos?.length) {
              const { data, error } = await cliente.storage
                .from('fotos-articulos')
                .createSignedUrls(post.fotos, 120);
              if (seleccion !== post.id) return;
              if (error || !data?.length) throw new Aviso('No se pudieron cargar las fotos.');
              for (const foto of data) {
                if (!foto.signedUrl) continue;
                const img = nodo('img');
                img.src = foto.signedUrl;
                img.alt = 'Foto de la publicación';
                $('elegida').append(img);
              }
            }
          }),
        );
        return fila;
      }),
    );
    if (!disponibles.length)
      $('resultados').append(nodo('p', 'No hay originales disponibles para esta búsqueda.'));
  }
  function volver() {
    $('aviso').textContent = '';
    $('aprobar').hidden = true;
    $('buscador').hidden = false;
    seleccion = undefined;
    $('elegida').replaceChildren();
    buscar();
  }
  $('buscar').oninput = buscar;
  $('volver').onclick = volver;
  $('nueva').onclick = () => {
    editando = undefined;
    $('titulo').textContent = 'Nueva promoción';
    $('volver').hidden = false;
    $('aprobar').querySelector('.principal').textContent = 'Aprobar promoción';
    $('buscar').value = '';
    volver();
    $('selector').showModal();
  };
  $('cerrar').onclick = () => $('selector').close();
  $('selector').onclose = () => {
    seleccion = undefined;
    $('elegida').replaceChildren();
  };
  $('aprobar').onsubmit = ejecutar(async () => {
    const marca = $('marca').value.trim();
    if (!marca || !seleccion) throw new Aviso('Elegí una publicación e indicá la marca.');
    await cambiar(seleccion, marca, editando?.activa ?? true);
  });
})();
