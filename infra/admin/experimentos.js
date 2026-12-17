(() => {
  'use strict';
  const fecha = new Intl.DateTimeFormat('es-AR', {
    timeZone: 'America/Argentina/Buenos_Aires',
    dateStyle: 'short',
    timeStyle: 'short',
  });
  const numero = new Intl.NumberFormat('es-AR');
  const porcentaje = new Intl.NumberFormat('es-AR', { style: 'percent', maximumFractionDigits: 2 });
  const ctr = (variante) =>
    variante.impresiones ? porcentaje.format(variante.clics / variante.impresiones) : '—';

  function nodo(tipo, texto, clase) {
    const el = document.createElement(tipo);
    el.textContent = texto;
    if (clase) el.className = clase;
    return el;
  }
  function boton(texto, accion, clase) {
    const b = nodo('button', texto, clase);
    b.type = 'button';
    b.onclick = accion;
    return b;
  }

  function comparacion(prueba, finalizar) {
    const bloque = nodo('section', '', 'comparacion-ads');
    const cabecera = nodo('div', '', 'barra');
    const activa = prueba.estado === 'activa';
    cabecera.append(
      nodo('h3', prueba.marca),
      nodo('strong', prueba.estado, activa ? 'activa' : ''),
    );
    if (activa)
      cabecera.append(
        boton('Finalizar prueba', () => {
          if (
            !confirm(
              `¿Finalizar la prueba de ${prueba.marca}? Las dos publicaciones seguirán habilitadas para la rotación normal.`,
            )
          )
            return;
          return finalizar(prueba.id);
        }),
      );
    bloque.append(
      cabecera,
      nodo(
        'small',
        `Inicio: ${fecha.format(new Date(prueba.inicio))}` +
          (prueba.fin ? ` · Fin: ${fecha.format(new Date(prueba.fin))}` : ''),
      ),
    );
    const tabla = nodo('table', '');
    tabla.setAttribute('aria-label', `Resultados de ${prueba.marca}`);
    const fila = tabla.createTHead().insertRow();
    for (const texto of ['Indicador', 'Variante A', 'Variante B']) {
      const th = nodo('th', texto);
      th.scope = 'col';
      fila.append(th);
    }
    const cuerpo = tabla.createTBody();
    for (const [titulo, valor] of [
      ['Anuncio', (p) => p.codigo],
      ['Versión', (p) => p.version],
      ['Lectores únicos', (p) => numero.format(p.alcance)],
      ['Impresiones', (p) => numero.format(p.impresiones)],
      ['Clics', (p) => numero.format(p.clics)],
      ['CTR', ctr],
    ]) {
      const f = cuerpo.insertRow();
      const th = nodo('th', titulo);
      th.scope = 'row';
      f.append(th, nodo('td', valor(prueba.a)), nodo('td', valor(prueba.b)));
    }
    bloque.append(tabla);
    const { a, b } = prueba;
    let lectura;
    if (prueba.estado === 'interrumpida') {
      lectura =
        'La comparación se interrumpió. Revisá la vigencia, el estado y la versión de las piezas.';
    } else if (
      Math.min(a.impresiones, b.impresiones) < 100 ||
      Math.min(a.alcance, b.alcance) < 50
    ) {
      lectura =
        'Muestra insuficiente. Para comparar, buscá al menos 100 impresiones y 50 lectores en cada variante.';
    } else {
      const diferencia = a.clics / a.impresiones - b.clics / b.impresiones;
      lectura =
        ctr(a) === ctr(b)
          ? 'Ambas variantes tienen el mismo CTR mostrado.'
          : `La variante ${diferencia > 0 ? 'A' : 'B'} tiene mayor CTR observado.`;
      lectura += ' Es un resultado descriptivo, no una garantía de rendimiento futuro.';
    }
    bloque.append(nodo('p', lectura));
    return bloque;
  }

  function nuevaPrueba(banco, pruebas, iniciar) {
    const ocupadas = new Set();
    for (const prueba of pruebas) {
      if (prueba.estado === 'activa') {
        ocupadas.add(banco.pieza(prueba.a.id)?.emprendimiento?.id);
        ocupadas.add(banco.pieza(prueba.b.id)?.emprendimiento?.id);
      }
    }
    const grupos = new Map();
    for (const pieza of banco.variantes()) {
      const id = pieza.emprendimiento.id;
      if (ocupadas.has(id)) continue;
      if (!grupos.has(id)) grupos.set(id, []);
      grupos.get(id).push(pieza);
    }
    const form = nodo('form', '', 'nueva-prueba');
    const etiqueta = nodo('label', 'Emprendimiento');
    const selector = nodo('select', '');
    for (const [id, piezas] of grupos) {
      if (piezas.length < 2) continue;
      const { marca, codigo, emprendimiento } = piezas[0];
      selector.add(
        new Option([marca, emprendimiento.ciudad, codigo].filter(Boolean).join(' · '), id),
      );
    }
    if (!selector.length) {
      const ayuda = nodo('div', '', 'nueva-prueba');
      ayuda.append(
        nodo('h3', 'Cómo preparar una prueba'),
        nodo(
          'p',
          'Necesitás dos publicaciones activas, vigentes y con enlace de una misma ficha sin otra prueba en curso.',
        ),
      );
      if (grupos.size) {
        const campo = nodo('label', 'Emprendimiento con una sola variante disponible');
        const ficha = nodo('select', '');
        for (const [id, [pieza]] of grupos)
          ficha.add(new Option(`${pieza.marca} · ${pieza.codigo}`, id));
        campo.append(ficha);
        ayuda.append(
          campo,
          boton('Crear segunda variante', () => banco.crearConFicha(ficha.value), 'principal'),
        );
      } else {
        ayuda.append(
          boton('Ir al Banco de publicaciones', () =>
            document.querySelector('#navegacion [data-vista="banco"]').click(),
          ),
        );
      }
      return ayuda;
    }
    etiqueta.append(selector);
    const opciones = nodo('div', '', 'variantes-ads');
    const campos = ['A', 'B'].map((letra) => {
      const campo = nodo('label', `Variante ${letra}`);
      const select = nodo('select', '');
      select.name = letra;
      select.required = true;
      const columna = nodo('div', '');
      const texto = nodo('p', '');
      const ver = boton('Previsualizar', () => banco.abrirAnuncio(banco.pieza(select.value), true));
      ver.setAttribute('aria-label', `Previsualizar variante ${letra}`);
      campo.append(select);
      columna.append(campo, texto, ver);
      opciones.append(columna);
      return { select, texto };
    });
    selector.onchange = () => {
      const piezas = grupos.get(selector.value);
      const seleccion = piezas.slice(0, 2);
      function pintar() {
        campos.forEach(({ select, texto }, i) => {
          select.value = seleccion[i].id;
          texto.textContent = seleccion[i].texto;
        });
      }
      campos.forEach(({ select }, i) => {
        select.replaceChildren(
          ...piezas.map((p) => new Option(`${p.codigo} · v${p.version}`, p.id)),
        );
        select.onchange = () => {
          const elegida = banco.pieza(select.value);
          if (elegida.id === seleccion[1 - i].id) seleccion[1 - i] = seleccion[i];
          seleccion[i] = elegida;
          pintar();
        };
      });
      pintar();
    };
    selector.onchange();
    const confirmar = nodo('button', 'Iniciar prueba', 'principal');
    form.append(
      nodo('h3', 'Nueva prueba'),
      etiqueta,
      opciones,
      nodo(
        'p',
        'Cambiá un solo elemento, por ejemplo la portada, y mantené el mismo destino. Editar, pausar o retirar una variante interrumpe la prueba.',
      ),
      confirmar,
    );
    form.onsubmit = (evento) => {
      evento.preventDefault();
      const [a, b] = campos.map((c) => c.select.value);
      if (!a || !b || a === b) return;
      return iniciar(a, b);
    };
    return form;
  }

  window.crearExperimentos = (cliente, salir) => {
    const panel = document.getElementById('pruebas-ads');
    const lista = document.getElementById('lista-pruebas');
    const estado = document.getElementById('estado-pruebas');
    let generacion = 0;
    async function mostrar(vista, banco) {
      const actual = ++generacion;
      panel.hidden = vista !== 'pruebas' || !banco;
      lista.replaceChildren();
      estado.textContent = '';
      if (panel.hidden) return;
      let ocupado = false;
      async function ejecutar(rpc, parametros) {
        if (ocupado || actual !== generacion) return;
        ocupado = true;
        lista.querySelectorAll('button,select').forEach((el) => {
          el.disabled = true;
        });
        estado.textContent = rpc ? 'Guardando…' : 'Consultando pruebas…';
        let guardado = false;
        try {
          if (rpc) {
            await cliente.rpc(rpc, parametros).throwOnError();
            if (actual !== generacion) return;
            guardado = true;
          }
          const { data } = await cliente.rpc('pruebas_ads').throwOnError();
          if (actual !== generacion) return;
          const crear = nuevaPrueba(banco, data, (a, b) =>
            ejecutar('iniciar_prueba_ads', { a, b }),
          );
          lista.replaceChildren();
          for (const activa of [true, false]) {
            const grupo = data.filter((p) => (p.estado === 'activa') === activa);
            if (grupo.length) {
              lista.append(nodo('h3', activa ? 'En curso' : 'Historial'));
              for (const p of grupo)
                lista.append(
                  comparacion(p, (prueba) => ejecutar('finalizar_prueba_ads', { prueba })),
                );
            }
            if (activa) lista.append(crear);
          }
          estado.textContent = guardado ? 'Cambio guardado.' : '';
        } catch (error) {
          if (actual !== generacion) return;
          lista.replaceChildren();
          if (['42501', 'PGRST303'].includes(error.code) || error.status === 401) {
            await salir();
            return;
          }
          estado.textContent = guardado
            ? 'Cambio guardado. Tocá Actualizar para ver el resultado.'
            : 'No pudimos confirmar la operación. Tocá Actualizar y revisá las variantes antes de reintentar.';
        } finally {
          ocupado = false;
        }
      }
      return ejecutar();
    }
    return { mostrar };
  };
})();
