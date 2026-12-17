(() => {
  const entero = new Intl.NumberFormat('es-AR');
  const decimal = new Intl.NumberFormat('es-AR', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  });
  const indicadores = ['Impresiones', 'Alcance único', 'Clics', 'CTR', 'Frecuencia'];

  function nodo(tipo, texto, clase) {
    const elemento = document.createElement(tipo);
    if (texto != null) elemento.textContent = texto;
    if (clase) elemento.className = clase;
    return elemento;
  }

  function fecha(dia) {
    return dia.split('-').reverse().join('/');
  }

  function valores({ impresiones, alcance, clics }) {
    return [
      entero.format(impresiones),
      entero.format(alcance),
      entero.format(clics),
      impresiones ? `${decimal.format((100 * clics) / impresiones)} %` : '—',
      alcance ? decimal.format(impresiones / alcance) : '—',
    ];
  }

  function resumen(datos) {
    const lista = nodo('dl');
    valores(datos).forEach((valor, i) => {
      const item = nodo('div');
      item.append(nodo('dt', indicadores[i]), nodo('dd', valor));
      lista.append(item);
    });
    return lista;
  }

  function serie(diario, desde, hasta) {
    const porDia = new Map(diario.map((fila) => [fila.dia, fila]));
    const filas = [];
    const fin = Date.parse(hasta);
    for (let t = Date.parse(desde); t <= fin; t += 86400000) {
      const dia = new Date(t).toISOString().slice(0, 10);
      filas.push(porDia.get(dia) ?? { dia, impresiones: 0, alcance: 0, clics: 0 });
    }
    return filas;
  }

  function grafico(filas) {
    const grafico = nodo('div', null, 'est-grafico');
    grafico.setAttribute('aria-hidden', 'true'); // La tabla contiene los valores exactos.
    const ns = 'http://www.w3.org/2000/svg';
    for (const [campo, nombre] of [
      ['impresiones', 'Impresiones'],
      ['alcance', 'Alcance único'],
      ['clics', 'Clics'],
    ]) {
      const maximo = filas.reduce((max, fila) => Math.max(max, fila[campo]), 0);
      const titulo = nodo('div');
      titulo.append(
        nodo('strong', nombre),
        nodo('span', `Máximo diario: ${entero.format(maximo)}`),
      );
      const svg = document.createElementNS(ns, 'svg');
      svg.setAttribute('viewBox', `0 0 ${filas.length} 100`);
      svg.setAttribute('preserveAspectRatio', 'none');
      filas.forEach((fila, i) => {
        if (!fila[campo]) return;
        const alto = (100 * fila[campo]) / maximo;
        const barra = document.createElementNS(ns, 'rect');
        barra.setAttribute('x', i + 0.08);
        barra.setAttribute('width', '0.84');
        barra.setAttribute('y', 100 - alto);
        barra.setAttribute('height', alto);
        const ayuda = document.createElementNS(ns, 'title');
        ayuda.textContent = `${fecha(fila.dia)} · ${nombre}: ${entero.format(fila[campo])}`;
        barra.append(ayuda);
        svg.append(barra);
      });
      grafico.append(titulo, svg);
    }
    const eje = nodo('div');
    eje.append(nodo('span', fecha(filas[0].dia)));
    if (filas.length > 1) eje.append(nodo('span', fecha(filas.at(-1).dia)));
    grafico.append(eje);
    return grafico;
  }

  function tabla(filas, pieza) {
    const nombre = pieza ? `Histórico diario de ${pieza}` : 'Histórico diario de todas las piezas';
    const zona = nodo('div', null, 'est-tabla');
    zona.tabIndex = 0;
    zona.setAttribute('role', 'region');
    zona.setAttribute('aria-label', nombre);
    const tabla = nodo('table');
    tabla.setAttribute('aria-label', nombre);
    const cabecera = tabla.createTHead().insertRow();
    for (const etiqueta of ['Fecha', ...(pieza ? ['Versión'] : []), ...indicadores]) {
      const columna = nodo('th', etiqueta);
      columna.scope = 'col';
      cabecera.append(columna);
    }
    const cuerpo = tabla.createTBody();
    for (const fila of filas) {
      const tr = cuerpo.insertRow();
      const dia = nodo('th', fecha(fila.dia));
      dia.scope = 'row';
      tr.append(dia);
      if (pieza) tr.insertCell().textContent = fila.version;
      for (const valor of valores(fila)) tr.insertCell().textContent = valor;
    }
    zona.append(tabla);
    return zona;
  }

  function pieza(campana) {
    const bloque = nodo('section', null, 'est-pieza');
    const nombre = `${campana.marca} · ${campana.codigo || campana.id.slice(0, 8)}`;
    const origen = campana.origen === 'banco' ? 'Banco' : 'Muro';
    const estado = campana.activa ? 'Encendida' : 'Apagada';
    bloque.append(
      nodo('h4', nombre),
      nodo('p', `${origen} · ${estado} · Versión actual: ${campana.version}`),
    );
    if (campana.texto) bloque.append(nodo('p', campana.texto, 'est-texto'));
    bloque.append(resumen(campana));
    if (campana.diario.length) {
      const detalle = nodo('details');
      detalle.append(nodo('summary', 'Ver días con actividad por versión'));
      detalle.addEventListener('toggle', () => {
        if (!detalle.open || detalle.querySelector('table')) return;
        const filas = [...campana.diario].sort(
          (a, b) => a.dia.localeCompare(b.dia) || a.version - b.version,
        );
        detalle.append(tabla(filas, nombre));
      });
      bloque.append(detalle);
    }
    return bloque;
  }

  window.pintarEstadisticas = (contenedor, datos, desde, hasta) => {
    const informe = nodo('div', null, 'est-informe');
    informe.append(
      nodo('h3', `Resultados del ${fecha(desde)} al ${fecha(hasta)}`),
      resumen(datos.total),
      nodo(
        'p',
        'El alcance único cuenta a cada persona una sola vez en el período. No se suma entre días ni entre piezas.',
      ),
      nodo(
        'p',
        'CTR: clics cada 100 impresiones. Frecuencia: promedio de impresiones por persona alcanzada.',
      ),
    );
    const filas = serie(datos.diario, desde, hasta);
    informe.append(nodo('h3', 'Histórico diario'));
    if (filas.some((fila) => fila.impresiones || fila.clics)) informe.append(grafico(filas));
    else informe.append(nodo('p', 'No hubo actividad en este período.'));
    if (filas.length) informe.append(tabla(filas));
    informe.append(nodo('h3', 'Resultados por pieza'));
    for (const campana of datos.campanas) informe.append(pieza(campana));
    if (!datos.campanas.length) informe.append(nodo('p', 'No hay piezas para mostrar.'));
    contenedor.replaceChildren(informe);
  };
})();
