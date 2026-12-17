/* global entorno */
(() => {
  const $ = (id) => document.getElementById(id);
  if (
    typeof entorno === 'undefined' ||
    location.origin !== entorno.origen ||
    !window.supabase ||
    !window.crearBanco
  ) {
    $('restaurando').hidden = true;
    $('estado').textContent = 'No pudimos iniciar Mis solicitudes. Recargá la página.';
    return;
  }

  const storageKey = `motoya-solicitar-${entorno.produccion ? 'prod' : 'dev'}`;
  const cliente = window.supabase.createClient(entorno.url, entorno.clave, {
    auth: { storageKey, persistSession: true, detectSessionInUrl: false, autoRefreshToken: true },
  });
  $('entorno').textContent = entorno.produccion ? '' : 'Desarrollo';
  const botones = document.querySelectorAll('#acceso button');
  let cuenta;
  let banco;
  let generacion = 0;
  let ocupado = false;
  let cerrando = false;
  let revision = 0;
  const lecturas = new Map();

  function nodo(etiqueta, texto) {
    const elemento = document.createElement(etiqueta);
    elemento.textContent = texto;
    return elemento;
  }

  function consejo(pieza, { impresiones, clics }) {
    if (!impresiones)
      return 'Todavía no hay impresiones en este período. Revisá el estado y las fechas de publicación.';
    if (!pieza.enlace)
      return 'La publicación actual no tiene enlace. Si querés recibir consultas, probá sumar uno de contacto.';
    if (impresiones < 100)
      return 'Hay menos de 100 impresiones. Como referencia, esperá a tener más datos antes de comparar clics.';
    if (!clics)
      return 'Hubo al menos 100 impresiones y ningún clic. Revisá que el enlace funcione y explicá qué va a encontrar quien lo abra.';
    return 'Ya hubo clics. Si probás otra versión, cambiá solo la foto o el texto y compará los clics cada 100 impresiones en períodos similares.';
  }

  function resultados({ inicio, hoy, campanas }, propias) {
    const filas = campanas.filter(c => propias.has(c.id));
    if (!filas.length) return [nodo('p', 'Todavía no hay resultados para tus publicaciones.')];
    const fecha = dia => dia.split('-').reverse().join('/');
    return [
      nodo('p', `Del ${fecha(inicio)} al ${fecha(hoy)}. El alcance cuenta personas distintas por publicación. El CTR indica qué porcentaje de impresiones recibió un clic. Los datos pueden incluir versiones anteriores. Las sugerencias son orientativas y no garantizan resultados.`),
      ...filas.map(c => {
        const pieza = propias.get(c.id);
        const fila = document.createElement('section');
        const cifras = document.createElement('dl');
        const ctr = c.impresiones ? (c.clics / c.impresiones).toLocaleString('es-AR', {style:'percent',maximumFractionDigits:2}) : '—';
        for (const [nombre, valor] of [['Impresiones', c.impresiones], ['Alcance', c.alcance], ['Clics', c.clics], ['CTR', ctr]]) {
          const par = document.createElement('div');
          par.append(nodo('dt', nombre), nodo('dd', valor.toLocaleString('es-AR')));
          cifras.append(par);
        }
        fila.append(nodo('h3', `${c.marca} · ${c.codigo}`), cifras, nodo('p', consejo(pieza, c)));
        return fila;
      }),
    ];
  }

  function contarAvisos() {
    const cantidad = $('avisos').querySelectorAll('button').length;
    $('sin-leer').textContent = cantidad ? `· ${cantidad} sin leer` : '';
  }

  function avisos(datos, propias) {
    const tipos = new Map([['aprobado', 'Aprobada'], ['rechazado', 'Rechazada'], ['vencido', 'Vencida']]);
    const filas = datos.filter(a => propias.has(a.anuncio) && tipos.has(a.tipo));
    if (!filas.length) return [nodo('p', 'Todavía no tenés avisos.')];
    return filas.map(a => {
      const fila = document.createElement('section');
      const titulo = `${tipos.get(a.tipo)} · ${a.codigo}`;
      const fecha = new Date(a.fecha).toLocaleString('es-AR', {
        dateStyle: 'short', timeStyle: 'short', timeZone: 'America/Argentina/Buenos_Aires',
      });
      fila.append(nodo('h3', titulo), nodo('small', fecha));
      if (a.tipo === 'rechazado' && a.motivo) fila.append(nodo('p', a.motivo));
      if (a.leido) {
        fila.append(nodo('span', 'Leído'));
        return fila;
      }
      const boton = nodo('button', 'Marcar como leído');
      boton.setAttribute('aria-label', `Marcar como leído: ${titulo}, ${fecha}`);
      const estado = nodo('span', '');
      estado.setAttribute('role', 'status');
      fila.append(boton, estado);
      // Si el banco se repinta durante la escritura, la nueva fila espera la misma confirmación.
      async function confirmar(lectura) {
        boton.disabled = true;
        estado.textContent = '';
        try {
          await lectura;
          if (!boton.isConnected) return;
          boton.remove();
          estado.textContent = 'Leído';
          contarAvisos();
        } catch {
          if (lecturas.get(a.id) === lectura) lecturas.delete(a.id);
          if (!boton.isConnected) return;
          boton.disabled = false;
          estado.textContent = 'No pudimos marcar el aviso como leído. Volvé a intentarlo.';
        }
      }
      boton.onclick = () => {
        if (!boton.isConnected) return;
        const lectura = Promise.resolve(cliente.rpc('leer_aviso_ads', { aviso: a.id }).throwOnError());
        lecturas.set(a.id, lectura);
        confirmar(lectura);
      };
      if (lecturas.has(a.id)) confirmar(lecturas.get(a.id));
      return fila;
    });
  }

  function actualizarPaneles(propias) {
    const turno = ++revision;
    $('sin-leer').textContent = '';
    async function cargar(id, rpc, pintar) {
      const panel = $(id);
      panel.replaceChildren();
      panel.parentElement.hidden = !propias.size;
      if (!propias.size) {
        panel.parentElement.open = false;
        return;
      }
      panel.textContent = 'Cargando…';
      try {
        const { data } = await cliente.rpc(rpc).throwOnError();
        if (turno !== revision) return;
        panel.replaceChildren(...pintar(data, propias));
        if (id === 'avisos') contarAvisos();
      } catch {
        if (turno !== revision) return;
        panel.textContent = `No pudimos cargar tus ${id}. Tocá Actualizar para volver a intentar.`;
        if (id === 'avisos') $('sin-leer').textContent = '· No disponibles';
      }
    }
    cargar('avisos', 'avisos_ads', avisos);
    cargar('resultados', 'mis_estadisticas_ads', resultados);
  }

  function resumir(datos) {
    const fichas = new Map();
    let pendientes = 0;
    let aprobadas = 0;
    let rechazadas = 0;
    for (const { estado, emprendimiento: ficha } of datos) {
      if (estado === 'pendiente') pendientes++;
      if (estado === 'activo' || estado === 'pausado') aprobadas++;
      if (estado === 'rechazado') rechazadas++;
      if (ficha?.id && ficha.propietario === cuenta) fichas.set(ficha.id, ficha);
    }
    $('fichas').replaceChildren();
    for (const ficha of fichas.values()) {
      const fila = document.createElement('li');
      const nombre = document.createElement('strong');
      nombre.textContent = ficha.nombre;
      const estado = ficha.estado === 'activo' ? 'aprobada'
        : ficha.estado === 'rechazado' ? 'rechazada' : 'en revisión';
      fila.append(nombre, `Ficha ${estado}`);
      $('fichas').append(fila);
    }
    $('pendientes').textContent = pendientes;
    $('aprobadas').textContent = aprobadas;
    $('rechazadas').textContent = rechazadas;
    $('orientacion').textContent = !fichas.size
      ? 'Abrí «Nueva solicitud». Al enviarla se registra tu ficha y MotoYa revisa la publicación.'
      : rechazadas ? 'Revisá el motivo en la publicación rechazada y elegí «Corregir y reenviar». Volverá a revisión con el mismo código.'
      : 'Podés usar tu ficha en otra solicitud. Cada publicación requiere revisión. Las aprobadas pueden estar programadas, activas, pausadas o finalizadas.';
    $('resumen').hidden = false;
  }

  document.addEventListener('visibilitychange', () => {
    if (document.visibilityState === 'visible') banco?.cargar();
  });

  function limpiar() {
    generacion++;
    lecturas.clear();
    actualizarPaneles(new Map());
    cuenta = undefined;
    $('seguimiento').hidden = $('resumen').hidden = true;
    $('fichas').replaceChildren();
    for (const id of ['pendientes', 'aprobadas', 'rechazadas', 'orientacion']) $(id).textContent = '';
    $('banco').hidden =
      $('salir').hidden =
      $('verificacion').hidden =
      $('restaurando').hidden =
        true;
    banco?.destruir();
    banco = undefined;
    $('banco').replaceChildren();
    $('estado').textContent = $('envio').textContent = '';
    $('ingreso').reset();
    $('verificacion').reset();
    $('acceso').hidden = $('ingreso').hidden = false;
  }

  async function salir() {
    cerrando = true;
    limpiar();
    try {
      const { error } = await cliente.auth.signOut({ scope: 'local' });
      if (error) throw error;
    } catch {
      localStorage.removeItem(storageKey);
      location.reload();
    } finally {
      cerrando = false;
    }
  }

  class Aviso extends Error {}
  function ejecutar(accion) {
    return async (evento) => {
      evento?.preventDefault();
      if (ocupado || cerrando) return;
      ocupado = true;
      const actual = generacion;
      $('estado').textContent = $('envio').textContent = '';
      botones.forEach((boton) => {
        boton.disabled = true;
      });
      try {
        await accion(actual);
      } catch (error) {
        if (actual !== generacion) return;
        if (error instanceof Aviso) {
          $('estado').textContent = error.message;
        } else {
          await salir();
          $('estado').textContent = 'No pudimos comprobar el acceso. Volvé a iniciar sesión.';
        }
      } finally {
        ocupado = false;
        botones.forEach((boton) => {
          boton.disabled = false;
        });
      }
    };
  }

  async function pedirCodigo(actual) {
    const { error } = await cliente.functions.invoke('mandar-codigo', { method: 'POST' });
    if (actual !== generacion) return;
    if (error)
      throw new Aviso(
        error.context?.status === 429
          ? 'Alcanzaste el límite de envíos. Volvé a probar más tarde.'
          : 'No pudimos enviar el código. Probá con «Enviar otro código».',
      );
    $('codigo').value = '';
    $('codigo').focus();
    $('envio').textContent = 'Código enviado. Usá el último que recibiste.';
  }

  async function comprobar(actual, enviar = false) {
    const { data: baja } = await cliente.rpc('estado_de_cuenta').throwOnError();
    if (actual !== generacion) return;
    if (baja !== null) {
      await salir();
      $('estado').textContent =
        'Tu cuenta está desactivada. Gestioná la baja desde la app de MotoYa.';
      return;
    }
    const { data: verificada } = await cliente.rpc('mi_sesion_esta_verificada').throwOnError();
    if (actual !== generacion) return;
    $('restaurando').hidden = $('ingreso').hidden = true;
    $('salir').hidden = false;
    if (verificada !== true) {
      $('acceso').hidden = $('verificacion').hidden = false;
      $('codigo').focus();
      if (enviar) await pedirCodigo(actual);
      return;
    }
    $('acceso').hidden = true;
    $('seguimiento').hidden = $('banco').hidden = false;
    banco = window.crearBanco({
      cliente, cuenta, contenedor: $('banco'), admin: false,
      alPintar(datos) {
        if (actual !== generacion) return;
        const propias = datos.filter(a => a.solicitante === cuenta);
        resumir(propias);
        actualizarPaneles(new Map(propias.filter(a => a.id).map(a => [a.id, a])));
      },
    });
    $('seguimiento').focus();
    await banco.cargar();
  }

  $('ingreso').onsubmit = ejecutar(async (actual) => {
    const password = $('clave').value;
    $('clave').value = '';
    const { data, error } = await cliente.auth.signInWithPassword({
      email: $('correo').value.trim(),
      password,
    });
    if (actual !== generacion) return;
    if (error || !data.session) throw new Aviso('Revisá el correo y la contraseña.');
    cuenta = data.user.id;
    await comprobar(actual, true);
  });
  $('reenviar').onclick = ejecutar(pedirCodigo);
  $('verificacion').onsubmit = ejecutar(async (actual) => {
    const codigo = $('codigo').value;
    $('codigo').value = '';
    const { data } = await cliente.rpc('verificar_codigo_de_ingreso', { codigo }).throwOnError();
    if (actual !== generacion) return;
    if (data !== 'ok') throw new Aviso('Código incorrecto o vencido. Revisalo o pedí otro.');
    await comprobar(actual);
    if (actual === generacion && !banco)
      throw new Aviso('No pudimos verificar la sesión. Pedí otro código.');
  });
  $('salir').onclick = salir;
  cliente.auth.onAuthStateChange((evento, sesion) => {
    if (evento === 'SIGNED_OUT' || (evento === 'SIGNED_IN' && cuenta && sesion?.user.id !== cuenta))
      limpiar();
  });

  ejecutar(async (actual) => {
    const {
      data: { session },
      error,
    } = await cliente.auth.getSession();
    if (actual !== generacion) return;
    if (error) throw error;
    if (!session) return limpiar();
    const {
      data: { user },
      error: fallo,
    } = await cliente.auth.getUser();
    if (actual !== generacion) return;
    if (fallo || !user) throw fallo;
    cuenta = user.id;
    await comprobar(actual);
  })();
})();
