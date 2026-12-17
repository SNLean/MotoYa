(() => {
  'use strict';
  const $ = (id) => document.getElementById(id);
  const fechaAR = new Intl.DateTimeFormat('sv-SE', { timeZone: 'America/Argentina/Buenos_Aires' });
  const porcentaje = new Intl.NumberFormat('es-AR', { style: 'percent', maximumFractionDigits: 2 });
  const fecha = (iso) => iso.split('-').reverse().join('/');
  function dias(iso, cantidad) {
    const dia = new Date(`${iso}T00:00:00Z`);
    dia.setUTCDate(dia.getUTCDate() + cantidad);
    return dia.toISOString().slice(0, 10);
  }
  function periodo(rango, hoy) {
    if (rango === 'personalizado') return [$('desde-ads').value, $('hasta-ads').value];
    if (rango === 'ayer') return [dias(hoy, -1), dias(hoy, -1)];
    const primero = hoy.slice(0, 8) + '01';
    if (rango === 'mes') return [primero, hoy];
    if (rango === 'anterior') {
      const fin = dias(primero, -1);
      return [fin.slice(0, 8) + '01', fin];
    }
    return [dias(hoy, 1 - Number(rango)), hoy];
  }

  // Dos semanas completas de la misma versión. No sumar alcances diarios:
  // el servidor cuenta lectores distintos para toda la consulta.
  function evaluar(campana, hoy, inicio) {
    const corte = dias(hoy, -7);
    const semanas = [0, 1].map(() => ({ dias: 0, vistas: 0, clics: 0 }));
    let anteriores = false;
    for (const fila of campana.diario) {
      if (fila.dia >= hoy || fila.dia < dias(hoy, -14) || !fila.impresiones) continue;
      if (fila.version !== campana.version) {
        anteriores = true;
        continue;
      }
      const semana = semanas[Number(fila.dia >= corte)];
      semana.dias++;
      semana.vistas += fila.impresiones;
      semana.clics += fila.clics;
    }
    const [antes, ahora] = semanas;
    if (inicio > dias(hoy, -14) || semanas.some((s) => s.dias < 3 || s.vistas < 100)) {
      return {
        nivel: 3,
        titulo: 'En observación',
        detalle: 'Faltan impresiones o días comparables de esta versión.',
      };
    }
    const base = antes.clics / antes.vistas;
    const actual = ahora.clics / ahora.vistas;
    const detalle = `CTR semanal: ${porcentaje.format(base)} → ${porcentaje.format(actual)}.`;
    const frecuencia = campana.alcance ? campana.impresiones / campana.alcance : 0;
    if (antes.clics >= 5 && actual <= base * 0.7) {
      if (!anteriores && frecuencia >= 2) {
        return {
          nivel: 0,
          titulo: 'Posible fatiga',
          detalle: `${detalle} Cada lector vio la pieza ${frecuencia.toLocaleString('es-AR', { maximumFractionDigits: 1 })} veces en promedio. Probá otra portada o un texto diferente y compará la nueva versión.`,
        };
      }
      return {
        nivel: 1,
        titulo: 'Bajaron los clics por impresión',
        detalle: `${detalle} Revisá si la propuesta sigue vigente. La caída por sí sola no confirma fatiga.`,
      };
    }
    if (!ahora.clics)
      return {
        nivel: 1,
        titulo: 'Sin clics esta semana',
        detalle: `${detalle} Revisá si el anuncio explica cómo contactar al emprendimiento.`,
      };
    return { nivel: 4, titulo: 'Sin señales de fatiga', detalle };
  }

  function nodo(tipo, texto, clase) {
    const el = document.createElement(tipo);
    el.textContent = texto;
    if (clase) el.className = clase;
    return el;
  }

  function optimizar(contenedor, datos, banco) {
    const { inicio, hoy } = datos;
    const activas = datos.campanas.filter((c) => {
      if (!c.activa) return false;
      if (c.origen !== 'banco') return true;
      const pieza = banco.pieza(c.id);
      return (!pieza?.inicio || pieza.inicio <= hoy) && (!pieza?.fin || pieza.fin >= hoy);
    });
    const resultados = activas
      .map((c) => {
        const pieza = c.origen === 'banco' ? banco.pieza(c.id) : null;
        const comparable = pieza && pieza.version === c.version;
        const evaluacion =
          comparable && !pieza.enlace
            ? {
                nivel: 2,
                titulo: 'Sin enlace comercial',
                detalle:
                  'Si querés recibir consultas, agregá un enlace de WhatsApp, Instagram o web. Sin enlace no se evalúa el CTR.',
              }
            : evaluar(c, hoy, inicio);
        const consejos = [];
        if (comparable) {
          if (!pieza.fotos?.length && !pieza.video)
            consejos.push('Sumá una foto del producto o del servicio para mostrar qué ofrecés.');
          if (pieza.emprendimiento?.categoria === 'otros')
            consejos.push(
              'Revisá si hay un rubro más preciso que «Otros» para diversificar la rotación.',
            );
        }
        return { c, pieza: comparable ? pieza : null, evaluacion, consejos };
      })
      .sort((a, b) => a.evaluacion.nivel - b.evaluacion.nivel);
    const resumen = nodo('section', '', 'lectura-ads');
    const alertas = resultados.filter((r) => r.evaluacion.nivel === 0).length;
    const reglas = nodo('details', '');
    reglas.append(
      nodo('summary', 'Cómo se detecta la fatiga'),
      nodo(
        'p',
        'Comparamos el CTR de dos semanas completas, sin contar hoy. Cada semana necesita al menos 100 impresiones en 3 días distintos de la versión actual.',
      ),
      nodo(
        'p',
        'Marcamos posible fatiga con al menos 5 clics previos, una caída relativa del CTR del 30 % o más y 2 o más impresiones por lector en 14 días, sin mezclar versiones. Es una señal orientativa, no una prueba de la causa.',
      ),
    );
    resumen.append(
      nodo('h3', 'Recomendaciones para campañas activas'),
      nodo(
        'p',
        `En revisión: ${activas.length} · Posible fatiga: ${alertas}. Los cambios los decidís vos.`,
      ),
      nodo(
        'p',
        `Comparación: ${fecha(dias(hoy, -14))} al ${fecha(dias(hoy, -8))} frente al ${fecha(dias(hoy, -7))} al ${fecha(dias(hoy, -1))}.`,
      ),
      reglas,
    );
    if (inicio > dias(hoy, -14))
      resumen.append(
        nodo(
          'p',
          `Historial desde el ${fecha(inicio)}. La primera comparación completa será posible el ${fecha(dias(inicio, 14))}.`,
        ),
      );
    contenedor.append(resumen);
    if (!activas.length) contenedor.append(nodo('p', 'No hay campañas activas para revisar.'));
    for (const { c, pieza, evaluacion, consejos } of resultados) {
      const fila = nodo('article', '', 'consejo-ads');
      const contenido = nodo('div', '');
      contenido.append(
        nodo(
          'small',
          [c.codigo || pieza?.codigo || `Muro ${c.id.slice(0, 8)}`, c.marca].join(' · '),
        ),
        nodo('h3', evaluacion.titulo, evaluacion.nivel < 2 ? 'alerta-ads' : ''),
        nodo('p', evaluacion.detalle),
        ...consejos.map((texto) => nodo('p', texto)),
      );
      const acciones = nodo('div', '', 'barra');
      if (pieza) {
        for (const previa of [true, false]) {
          const boton = nodo('button', previa ? 'Previsualizar' : 'Editar');
          boton.onclick = () => banco.abrirAnuncio(pieza, previa);
          acciones.append(boton);
        }
      } else {
        const boton = nodo('button', 'Ver campañas');
        boton.onclick = () => document.querySelector('#navegacion [data-vista="campanas"]').click();
        acciones.append(boton);
      }
      fila.append(contenido, acciones);
      contenedor.append(fila);
    }
  }

  window.crearAnalisis = (cliente, salir) => {
    const panel = $('analisis');
    const informe = $('informe-ads');
    const estado = $('estado-analisis');
    const filtros = $('periodo-ads');
    const rango = $('rango-ads');
    const desde = $('desde-ads');
    const hasta = $('hasta-ads');
    let solicitud = 0;
    let banco;
    let vista;

    function configurar() {
      const ocultar = rango.value !== 'personalizado';
      filtros.querySelector('button').hidden = ocultar;
      for (const campo of [desde, hasta]) {
        campo.disabled = campo.parentElement.hidden = ocultar;
      }
    }

    async function cargar() {
      if (panel.hidden || !banco) return;
      const actual = ++solicitud;
      const hoy = fechaAR.format(new Date());
      const recomendaciones = vista === 'optimizacion';
      const [inicio, fin] = recomendaciones
        ? [dias(hoy, -14), dias(hoy, -1)]
        : periodo(rango.value, hoy);
      informe.replaceChildren();
      if (!inicio || !fin || inicio > fin || fin > hoy || inicio < dias(hoy, -89)) {
        estado.textContent =
          'Elegí fechas en orden dentro de los últimos 90 días, hasta hoy inclusive.';
        return;
      }
      estado.textContent = 'Consultando resultados…';
      try {
        const { data } = await cliente
          .rpc('estadisticas_ads', { desde: inicio, hasta: fin })
          .throwOnError();
        if (actual !== solicitud) return;
        const primerDia = inicio < data.inicio ? data.inicio : inicio;
        estado.textContent = '';
        if (recomendaciones) {
          optimizar(informe, data, banco);
        } else if (fin < primerDia) {
          estado.textContent = `El historial comienza el ${fecha(primerDia)}. Elegí un período posterior.`;
        } else {
          if (inicio < primerDia)
            estado.textContent = `Hay datos desde el ${fecha(primerDia)}. Las cifras anteriores solo están en los acumulados.`;
          window.pintarEstadisticas(informe, data, primerDia, fin);
        }
      } catch (error) {
        if (actual !== solicitud) return;
        informe.replaceChildren();
        if (['42501', 'PGRST303'].includes(error.code) || error.status === 401) {
          await salir();
          $('estado').textContent = 'Sin acceso. Volvé a iniciar sesión.';
        } else
          estado.textContent = 'No pudimos cargar el informe. Tocá Actualizar para reintentar.';
      }
    }
    rango.onchange = () => {
      configurar();
      if (rango.value !== 'personalizado') return cargar();
      solicitud++;
      informe.replaceChildren();
      estado.textContent = 'Elegí las fechas y tocá Aplicar.';
      const hoy = fechaAR.format(new Date());
      desde.value ||= dias(hoy, -6);
      hasta.value ||= hoy;
    };
    filtros.onsubmit = (event) => {
      event.preventDefault();
      return cargar();
    };
    function mostrar(destino, actual) {
      solicitud++;
      vista = destino;
      banco = actual;
      informe.replaceChildren();
      estado.textContent = '';
      filtros.hidden = vista !== 'estadisticas';
      panel.hidden = filtros.hidden && vista !== 'optimizacion';
      if (panel.hidden) return;
      const hoy = fechaAR.format(new Date());
      desde.min = hasta.min = dias(hoy, -89);
      desde.max = hasta.max = hoy;
      return cargar();
    }
    function limpiar() {
      mostrar(null, null);
      filtros.reset();
      configurar();
    }
    return { mostrar, limpiar };
  };
})();
