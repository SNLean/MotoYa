(() => {
  const ojo =
    '<path d="M.5 12Q4 4 12 4t11.5 8Q20 20 12 20T.5 12ZM17 12a5 5 0 1 0-10 0 5 5 0 1 0 10 0Z"/><circle cx="12" cy="12" r="3"/>';
  const lapiz = '<path d="M3 16 15 4l5 5L8 21l-6 1zM16 3l1-1q2-2 4 0l1 1q2 2 0 4l-1 1z"/>';
  const cruz = '<path d="m5 3 7 7 7-7 2 2-7 7 7 7-2 2-7-7-7 7-2-2 7-7-7-7z"/>';
  const clave = (s) => s.trim().toLowerCase().normalize('NFD').replace(/\p{M}/gu, '');
  const capital = (s) => s.charAt(0).toUpperCase() + s.slice(1);
  const columnas = ['Anunciante', 'Categoría', 'Ubicación', 'Publicaciones', 'Estado', 'Acciones'];

  window.crearAnunciantes = ({
    cliente,
    anunciantes,
    nodo,
    iconoAccion,
    abrirAnuncio,
    estadoActual,
    categorias,
    provincias,
  }) => {
    const filtros = nodo('div', null, 'an-filtros');
    const buscar = nodo('input');
    buscar.type = 'search';
    buscar.placeholder = 'Buscar anunciante…';
    buscar.setAttribute('aria-label', 'Buscar anunciante');
    filtros.append(buscar);
    function filtro(nombre, opciones) {
      const campo = nodo('select');
      campo.setAttribute('aria-label', nombre);
      campo.add(new Option(nombre, ''));
      for (const opcion of opciones) campo.add(new Option(opcion, clave(opcion)));
      filtros.append(campo);
      return campo;
    }
    const categoria = filtro('Categoría', [...categorias, 'Muro']);
    const provincia = filtro('Provincia', provincias);
    const estado = filtro('Estado', ['Activo', 'Pendiente', 'Rechazado', 'Pausado']);
    const tabla = nodo('table', null, 'an-tabla');
    const encabezado = tabla.createTHead().insertRow();
    for (const nombre of columnas) {
      const th = nodo('th', nombre);
      th.scope = 'col';
      encabezado.append(th);
    }
    const cuerpo = tabla.createTBody();
    const vacio = nodo('p');
    vacio.setAttribute('role', 'status');
    const portal = nodo('a', 'Abrir formulario para emprendimientos', 'an-portal');
    portal.href = '/solicitar.html';
    portal.target = '_blank';
    portal.rel = 'noopener noreferrer';
    let filas = [];
    function filtrar() {
      const texto = clave(buscar.value);
      let visibles = 0;
      for (const item of filas) {
        item.fila.hidden =
          !item.texto.includes(texto) ||
          (categoria.value && item.categoria !== categoria.value) ||
          (provincia.value && item.provincia !== provincia.value) ||
          (estado.value && item.estado !== estado.value);
        if (!item.fila.hidden) visibles++;
      }
      tabla.hidden = !visibles;
      vacio.hidden = !!visibles;
      vacio.textContent = filas.length
        ? 'No hay anunciantes que coincidan con los filtros.'
        : 'No hay anunciantes.';
    }
    buscar.oninput = categoria.onchange = provincia.onchange = estado.onchange = filtrar;

    async function cargarLogos() {
      const pendientes = filas.filter((i) => i.ruta && !i.solicitado);
      for (const item of pendientes) item.solicitado = true;
      for (let i = 0; i < pendientes.length; i += 50) {
        const lote = pendientes.slice(i, i + 50);
        if (!lote[0].fila.isConnected) return;
        try {
          const { data } = await cliente.storage.from('ads').createSignedUrls(
            lote.map((item) => item.ruta),
            1800,
          );
          lote.forEach(({ logo }, j) => {
            if (!logo.isConnected || !data?.[j]?.signedUrl) return;
            const imagen = nodo('img');
            imagen.alt = '';
            imagen.onload = () => logo.replaceChildren(imagen);
            imagen.src = data[j].signedUrl;
          });
        } catch {
          // El nombre y las iniciales siguen disponibles si falla Storage.
          for (const item of lote) item.solicitado = false;
        }
      }
    }

    function ver(item) {
      const { nombre, grupo, ficha, logo, rubro, lugar } = item;
      const panel = nodo('dialog', null, 'an-ficha');
      panel.setAttribute('aria-label', `Ficha de ${nombre}`);
      const cabecera = nodo('div', null, 'an-cabecera');
      const marca = nodo('div', null, 'an-marca');
      marca.append(logo.cloneNode(true), nodo('h3', nombre));
      cabecera.append(
        marca,
        iconoAccion('Cerrar ficha', 'an-icono', cruz, () => panel.close()),
      );
      const contenido = nodo('div', null, 'an-cuerpo');
      function seccion(titulo) {
        const bloque = nodo('section');
        bloque.append(nodo('h4', titulo));
        contenido.append(bloque);
        return bloque;
      }
      function campo(lista, nombre, valor) {
        if (valor == null || valor === '') return;
        const par = nodo('div');
        par.append(nodo('dt', nombre), nodo('dd', valor));
        lista.append(par);
        return par.lastChild;
      }
      const info = seccion('Información comercial');
      if (ficha?.descripcion) info.append(nodo('p', ficha.descripcion));
      const datos = nodo('dl', null, 'an-datos');
      campo(datos, 'Estado', capital(item.estado));
      campo(datos, 'Categoría', rubro);
      campo(datos, 'Ubicación', lugar);
      if (ficha?.cobertura) {
        const zona = ficha.cobertura === 'provincial' ? ficha.provincia : ficha.zonas.join(', ');
        campo(datos, 'Cobertura', [capital(ficha.cobertura), zona].filter(Boolean).join(' · '));
      }
      campo(datos, 'WhatsApp', ficha?.whatsapp);
      campo(datos, 'Instagram', ficha?.instagram);
      campo(datos, 'Web', ficha?.web);
      const titular = campo(
        datos,
        'Propietario',
        ficha?.propietario ? 'Consultando…' : grupo[0].original?.autor,
      );
      info.append(datos);
      const rendimiento = seccion('Rendimiento acumulado');
      const metricas = nodo('dl', null, 'an-metricas');
      const total = (nombre) => grupo.reduce((suma, a) => suma + Number(a[nombre] ?? 0), 0);
      const vistas = total('impresiones'),
        clics = total('clics');
      campo(metricas, 'Impresiones', vistas.toLocaleString('es-AR'));
      campo(metricas, 'Alcance acumulado', total('alcance').toLocaleString('es-AR'));
      campo(metricas, 'Clicks', clics.toLocaleString('es-AR'));
      campo(
        metricas,
        'CTR',
        vistas
          ? (clics / vistas).toLocaleString('es-AR', { style: 'percent', maximumFractionDigits: 2 })
          : '—',
      );
      rendimiento.append(
        metricas,
        nodo(
          'small',
          'El alcance suma los lectores de cada día y publicación. Una persona puede contar más de una vez.',
        ),
      );
      const publicaciones = seccion(`Publicaciones (${grupo.length})`);
      for (const a of grupo) {
        const pieza = nodo('div', null, 'an-pieza');
        const texto = nodo('div');
        const situacion = a.estado ? estadoActual(a) : a.activa ? 'activo' : 'pausado';
        texto.append(
          nodo('strong', a.codigo || 'Promoción del Muro'),
          nodo('small', capital(situacion)),
        );
        const descripcion = a.texto || a.original?.texto;
        if (descripcion) texto.append(nodo('p', descripcion));
        const acciones = nodo('div', null, 'an-acciones');
        if (a.estado)
          acciones.append(
            iconoAccion(`Previsualizar ${a.codigo}`, 'an-icono', ojo, () => abrirAnuncio(a, true)),
          );
        if (editable(a)) acciones.append(editar(a, () => panel.close()));
        pieza.append(texto, acciones);
        publicaciones.append(pieza);
      }
      panel.append(cabecera, contenido);
      panel.onclose = () => panel.remove();
      panel.onclick = (e) => {
        if (e.target === panel && e.clientX < panel.getBoundingClientRect().left) panel.close();
      };
      anunciantes.append(panel);
      panel.showModal();
      if (ficha?.propietario) {
        cliente
          .from('perfiles_publicos')
          .select('id,nombre_completo')
          .in('id', [ficha.propietario])
          .throwOnError()
          .then(({ data }) => {
            titular.textContent = data[0]?.nombre_completo || 'Perfil no disponible';
          })
          .catch(() => {
            titular.textContent = 'Perfil no disponible';
          });
      }
    }
    function editable(a) {
      return a.editar || a.estado === 'activo' || a.estado === 'pausado';
    }
    function editar(a, cerrar) {
      return iconoAccion(`Editar ${a.codigo || a.marca}`, 'an-icono', lapiz, () => {
        cerrar?.();
        return a.editar ? a.editar() : abrirAnuncio(a);
      });
    }
    function pintar(marcas) {
      anunciantes.replaceChildren(filtros, tabla, vacio, portal);
      cuerpo.replaceChildren();
      filas = Array.from(marcas.values(), (grupo) => {
        const ficha = grupo[0].emprendimiento;
        const nombre = ficha?.nombre || grupo[0].marca;
        const rubro =
          categorias.find((c) => clave(c) === ficha?.categoria) || (ficha ? 'Otros' : 'Muro');
        const lugar =
          [...new Set([ficha?.ciudad, ficha?.provincia].filter(Boolean))].join(', ') || '—';
        const situacion =
          ficha?.estado ||
          (grupo.some((a) => a.activa || a.estado === 'activo')
            ? 'activo'
            : grupo[0].estado || 'pausado');
        const fila = cuerpo.insertRow();
        const palabras = nombre.trim().split(/\s+/);
        const iniciales = palabras[0].charAt(0) + (palabras.length > 1 ? palabras.at(-1).charAt(0) : '');
        const logo = nodo('span', iniciales.toUpperCase(), 'an-logo');
        logo.setAttribute('aria-hidden', 'true');
        const item = {
          fila,
          grupo,
          ficha,
          nombre,
          rubro,
          lugar,
          logo,
          ruta: grupo.find((a) => a.logo)?.logo,
          texto: clave(`${nombre} ${lugar} ${grupo.map((a) => a.codigo).join(' ')}`),
          categoria: clave(rubro),
          provincia: clave(ficha?.provincia || ''),
          estado: situacion,
        };
        const marca = nodo('button', null, 'an-marca');
        marca.append(logo, nodo('strong', nombre));
        marca.onclick = () => ver(item);
        fila.onclick = (e) => {
          if (!e.target.closest('button')) ver(item);
        };
        const indicador = nodo('span', capital(situacion), 'an-estado');
        indicador.dataset.estado = situacion;
        const acciones = nodo('div', null, 'an-acciones');
        acciones.append(iconoAccion(`Ver ficha de ${nombre}`, 'an-icono', ojo, () => ver(item)));
        const pieza = grupo.find(editable);
        if (pieza) acciones.append(editar(pieza));
        [marca, rubro, lugar, String(grupo.length), indicador, acciones].forEach((valor, i) => {
          const celda = fila.insertCell();
          if (i > 0 && i < 5) celda.dataset.label = columnas[i];
          celda.append(valor);
        });
        return item;
      });
      filtrar();
      if (anunciantes.parentElement.dataset.vista === 'anunciantes') cargarLogos();
    }
    return { pintar, cargarLogos };
  };
})();
