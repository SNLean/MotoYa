(() => {
  'use strict';
  const imagenes = { 'image/jpeg': 'jpg', 'image/png': 'png', 'image/webp': 'webp' };
  const formatos = { logo: imagenes, fotos: imagenes, video: { 'video/mp4': 'mp4' } };
  class Aviso extends Error {}

  function nodo(tipo, texto, clase) {
    const el = document.createElement(tipo);
    if (texto != null) el.textContent = texto;
    if (clase) el.className = clase;
    return el;
  }

  window.interruptorCampana = (marca, activa, cambiar) => {
    const boton = nodo('button', activa ? 'Encendida' : 'Apagada', 'interruptor');
    boton.type = 'button';
    boton.setAttribute('role', 'switch');
    boton.setAttribute('aria-label', `Campaña de ${marca}`);
    boton.setAttribute('aria-checked', String(activa));
    boton.onclick = cambiar;
    return boton;
  };

  function enlaceSeguro(valor) {
    try {
      const url = new URL(valor);
      return (
        /^https:\/\/[a-z0-9.-]+(:[0-9]+)?([/?#][^\s\\]*)?$/i.test(valor) &&
        url.protocol === 'https:'
      );
    } catch {
      return false;
    }
  }

  function vistaInteractiva(datos, archivos, urls) {
    const tarjeta = nodo('div', null, 'muestra');
    const dialogo = nodo('dialog', null, 'detalle-ads');
    const avisar = nodo('p', '', 'aviso-ads');
    avisar.setAttribute('role', 'status');
    function boton(nombre, accion, dibujo) {
      const b = nodo('button', dibujo ? null : nombre);
      b.type = 'button';
      b.setAttribute('aria-label', nombre);
      if (dibujo) {
        b.title = nombre;
        b.innerHTML = `<svg viewBox="0 0 24 24" width="23" height="23" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="${dibujo}"/></svg>`;
      }
      b.onclick = accion;
      return b;
    }
    function abrir(titulo, ...contenido) {
      const barra = nodo('div', null, 'barra');
      barra.append(nodo('h3', titulo), boton('Cerrar', () => dialogo.close()));
      dialogo.replaceChildren(barra, ...contenido);
      dialogo.setAttribute('aria-label', titulo);
      dialogo.showModal();
    }
    function enlace() {
      const link = nodo('a', 'Ver más', 'cta-ads');
      link.href = datos.enlace;
      link.rel = 'noopener noreferrer';
      link.target = '_blank';
      link.setAttribute('aria-label', `Ver más en ${new URL(datos.enlace).hostname} (nueva pestaña)`);
      link.append(nodo('span', '↗'));
      return link;
    }
    const ubicacion = [datos.ciudad, datos.provincia].filter(Boolean).join(', ');
    const cabecera = nodo('div', null, 'barra');
    const identidad = nodo('div');
    identidad.append(nodo('strong', datos.marca), nodo('small', 'Publicidad'));
    const oculto = boton('Volver a mostrar el anuncio', () => {
      oculto.hidden = true;
      tarjeta.hidden = false;
      menu.focus();
    });
    oculto.hidden = true;
    const menu = boton('Opciones de publicidad', () => {
      const ocultar = boton('Ocultar esta publicidad', () => {
        dialogo.close();
        tarjeta.querySelector('video')?.pause();
        tarjeta.hidden = true;
        oculto.hidden = false;
        oculto.focus();
      });
      abrir(datos.marca, nodo('p', ubicacion || 'Publicidad'), nodo('p', datos.texto),
        ...(datos.enlace ? [enlace()] : []), ocultar);
    }, 'M3 8h18M3 16h12');
    cabecera.append(identidad, menu);
    if (!datos.logo && !archivos.some(a => a.campo === 'logo')) {
      cabecera.prepend(nodo('span', datos.marca.slice(0, 2).toUpperCase(), 'inicial-ads'));
    }

    const acciones = nodo('div', null, 'acciones-ads');
    function alternar(b, activo, mensaje) {
      b.setAttribute('aria-pressed', String(activo));
      avisar.textContent = mensaje;
    }
    const gusta = boton('Me gusta', () => {
      const activo = gusta.getAttribute('aria-pressed') !== 'true';
      alternar(gusta, activo, activo ? 'Me gusta · Solo en la vista previa' : 'Me gusta eliminado');
    }, 'M12 21 3.6 12.4C-2 6.1 6-1 12 6c6-7 14 0 8.4 6.4Z');
    const consultar = boton('Consultar a la marca', () => {
      abrir(datos.marca, nodo('p', datos.texto), datos.enlace ? enlace() :
        nodo('p', 'La marca no agregó un enlace de contacto.'));
    }, 'M20 16a9 9 0 1 0-4 4l5 1Z');
    const compartir = boton('Compartir publicidad', () => {
      const mensaje = [datos.marca, datos.texto, datos.enlace].filter(Boolean).join('\n');
      const copiar = boton('Copiar mensaje', async () => {
        try {
          await navigator.clipboard.writeText(mensaje);
          copiar.textContent = 'Copiado';
        } catch {
          copiar.textContent = 'Seleccioná el texto para copiarlo';
        }
      });
      abrir('Así se compartirá', nodo('p', mensaje), copiar);
    }, 'M21 3 3 9l7 5 5 7 6-18ZM10 14 21 3');
    const guardar = boton('Guardar publicidad', () => {
      const activo = guardar.getAttribute('aria-pressed') !== 'true';
      alternar(guardar, activo, activo ? 'Guardada solo en la vista previa' : 'Quitada de la vista previa');
    }, 'M5 21V5a2 2 0 0 1 2-2h10a2 2 0 0 1 2 2v16l-7-5Z');
    for (const b of [guardar, gusta]) b.setAttribute('aria-pressed', 'false');
    acciones.append(gusta, consultar, compartir, guardar);

    const marco = nodo('div', null, 'marco-ads');
    const galeria = nodo('div', null, 'galeria-ads');
    marco.append(galeria);
    tarjeta.append(cabecera);
    let toque;
    for (const { campo, archivo, url } of archivos) {
      const medio = nodo(campo === 'video' ? 'video' : 'img');
      medio.src = url || URL.createObjectURL(archivo);
      if (!url) urls.push(medio.src);
      medio.onerror = () => { avisar.textContent = 'No se pudo mostrar un archivo. Revisá los adjuntos.'; };
      if (campo === 'video') {
        medio.controls = true;
        medio.playsInline = true;
        medio.preload = 'metadata';
        tarjeta.append(medio);
      } else if (campo === 'logo') {
        medio.alt = '';
        cabecera.prepend(medio);
      } else {
        if (!galeria.childElementCount) tarjeta.append(marco);
        medio.alt = `Foto ${galeria.childElementCount + 1} de ${datos.marca}`;
        const ampliar = boton(`Ampliar ${medio.alt}`, () => {
          if (toque) {
            clearTimeout(toque);
            toque = null;
            alternar(gusta, true, 'Me gusta · Solo en la vista previa');
            return;
          }
          toque = setTimeout(() => {
            toque = null;
            if (tarjeta.isConnected && !dialogo.open && tarjeta.getClientRects().length)
              abrir(medio.alt, medio.cloneNode());
          }, 280);
        });
        ampliar.append(medio);
        galeria.append(ampliar);
      }
    }
    const cantidad = galeria.childElementCount;
    if (cantidad > 1) {
      const indice = nodo('span', `1 / ${cantidad}`);
      const mover = direccion => galeria.scrollBy({left: direccion * galeria.clientWidth});
      const anterior = boton('Foto anterior', () => mover(-1), 'M15 5l-7 7 7 7');
      const proxima = boton('Foto siguiente', () => mover(1), 'M9 5l7 7-7 7');
      anterior.hidden = true;
      galeria.onscroll = () => {
        const actual = Math.round(galeria.scrollLeft / galeria.clientWidth) + 1;
        indice.textContent = `${actual} / ${cantidad}`;
        anterior.hidden = actual === 1;
        proxima.hidden = actual === cantidad;
      };
      marco.append(indice, anterior, proxima);
    }
    if (datos.enlace) tarjeta.append(enlace());
    const pie = nodo('div', null, 'texto-ads');
    pie.append(nodo('strong', datos.marca), ' ', datos.texto);
    const mas = boton('más', () => {
      const completo = pie.classList.toggle('completo');
      mas.textContent = completo ? 'menos' : 'más';
      mas.setAttribute('aria-expanded', String(completo));
    });
    mas.hidden = true;
    mas.setAttribute('aria-expanded', 'false');
    tarjeta.append(acciones, pie, mas, avisar);
    requestAnimationFrame(() => {
      if (pie.isConnected) mas.hidden = pie.scrollHeight <= pie.clientHeight + 1;
    });
    const contenedor = nodo('div');
    contenedor.append(tarjeta, oculto, dialogo);
    return contenedor;
  }

  const provincias = ['Buenos Aires', 'CABA', 'Catamarca', 'Chaco', 'Chubut', 'Córdoba',
    'Corrientes', 'Entre Ríos', 'Formosa', 'Jujuy', 'La Pampa', 'La Rioja', 'Mendoza',
    'Misiones', 'Neuquén', 'Río Negro', 'Salta', 'San Juan', 'San Luis', 'Santa Cruz',
    'Santa Fe', 'Santiago del Estero', 'Tierra del Fuego', 'Tucumán'];
  const categorias = ['Talleres', 'Repuestos', 'Cubiertas', 'Lubricantes', 'Cascos',
    'Indumentaria', 'Accesorios', 'Seguridad', 'Concesionarias', 'Seguros', 'Estética',
    'Turismo', 'Eventos', 'Capacitación', 'Grúas', 'Otros'];

  function detalleFicha(info, ficha, admin) {
    if (!ficha) return;
    const zonas = ficha.cobertura === 'provincial' ? ficha.provincia : ficha.zonas.join(', ');
    info.append(
      nodo('p', [ficha.nombre, ficha.categoria, ficha.ciudad, ficha.provincia].filter(Boolean).join(' · ')),
      nodo('p', ficha.descripcion ?? ''),
      nodo('p', `Cobertura ${ficha.cobertura}${zonas ? ': ' + zonas : ''}`),
    );
    for (const [nombre, valor] of [['WhatsApp', ficha.whatsapp], ['Instagram', ficha.instagram],
      ['Web', ficha.web], ['ID de ficha', ficha.id], ['Estado', ficha.estado],
      ['Propietario', admin && ficha.propietario]])
      if (valor) info.append(nodo('small', `${nombre}: ${valor}`));
  }

  function leerFicha(campos, nombre, reutilizada) {
    if (reutilizada) {
      const { id, descripcion, categoria, ciudad, provincia, whatsapp, instagram, web, cobertura, zonas } = reutilizada;
      return { id, nombre, descripcion, categoria, ciudad, provincia, whatsapp, instagram, web, cobertura, zonas };
    }
    const cobertura = campos.cobertura.value;
    const ciudad = campos.sede.value.trim();
    const provincia = campos.provinciaSede.value;
    const descripcion = campos.descripcion.value.trim();
    const web = campos.web.value.trim();
    if (!ciudad || !provincia || !campos.categoria.value)
      throw new Aviso('Completá la categoría, ciudad y provincia de la ficha.');
    const whatsapp = campos.whatsapp.value.replace(/[\s()-]/g, '');
    const instagram = campos.instagram.value.trim();
    if (whatsapp && !/^\+?\d{7,15}$/.test(whatsapp))
      throw new Aviso('Ingresá un WhatsApp de 7 a 15 dígitos con código de país.');
    if (instagram && !/^@?(?!.*\.\.)(?!.*\.$)[a-zA-Z0-9_][a-zA-Z0-9_.]{0,29}$/.test(instagram))
      throw new Aviso('Ingresá el usuario de Instagram, por ejemplo @taller.');
    if (web && !enlaceSeguro(web)) throw new Aviso('Usá una web HTTPS sin credenciales.');
    let zonas = [];
    if (cobertura === 'local') {
      zonas = [...new Set(campos.zonas.value.split(',').map(z => z.trim()).filter(Boolean))];
      if (!zonas.length) zonas.push(ciudad);
      if (zonas.length > 100) throw new Aviso('Indicá hasta 100 ciudades.');
    } else if (cobertura === 'regional') {
      zonas = Array.from(campos.region).filter(c => c.checked).map(c => c.value);
      if (zonas.length < 2) throw new Aviso('Elegí al menos dos provincias para la cobertura regional.');
    }
    return {
      ...(campos.ficha.value && { id: campos.ficha.value }),
      nombre, descripcion, categoria: campos.categoria.value, ciudad, provincia,
      whatsapp, instagram, web, cobertura, zonas,
    };
  }

  function formulario(admin, enviar, fichas, anuncio, existentes = []) {
    const correccion = !admin && !!anuncio;
    const fichaFija = correccion && !anuncio.puede_editar_ficha;
    const form = nodo('form', null, 'alta');
    form.noValidate = true;
    form.innerHTML = `
      <ol class="pasos" aria-label="Progreso">
        <li>Ficha</li><li>Contenido</li><li>Archivos</li><li>Campaña</li><li>Revisión</li>
      </ol>
      <section>
        <h3 tabindex="-1">Ficha del emprendimiento</h3>
        <label ${anuncio ? 'hidden' : ''}>Emprendimiento<select name="ficha"><option value="">Crear ficha nueva</option></select></label>
        <small>Difusión gratuita para emprendimientos del motociclismo. ${correccion
          ? (fichaFija ? 'La ficha es de solo lectura. Podés corregir el contenido, los archivos y la campaña.' : 'Podés corregir la ficha y la publicación antes de reenviarlas.')
          : anuncio ? 'Los cambios en la ficha y su cobertura se aplican a todas sus publicaciones.' : 'Creá una ficha o reutilizá una existente. Cada anuncio puede tener su propio logo.'}</small>
        <fieldset class="datos-ficha">
        <label>Nombre de la marca<input name="marca" placeholder="Ej. Taller Ruta 9" maxlength="60" required></label>
        <label>Categoría<select name="categoria" required><option value="">Elegí una categoría</option></select></label>
        <label>Descripción (opcional)<textarea name="descripcion" maxlength="2000" rows="2" placeholder="¿A qué se dedica el emprendimiento?"></textarea></label>
        <div class="par">
          <label>Provincia<select name="provinciaSede" required><option value="">Elegí una provincia</option></select></label>
          <label>Ciudad<input name="sede" maxlength="120" required></label>
        </div>
        <label>Cobertura<select name="cobertura">
          <option value="local">Local</option><option value="provincial">Provincial</option>
          <option value="regional">Regional</option><option value="nacional">Nacional</option>
        </select></label>
        <label>Ciudades de la misma provincia, separadas por comas
          <input name="zonas" placeholder="En blanco: solo la ciudad de la ficha"></label>
        <fieldset class="region" hidden><legend>Provincias cubiertas (mínimo dos)</legend></fieldset>
        <div class="par">
          <label>WhatsApp (opcional)<input type="tel" name="whatsapp"></label>
          <label>Instagram (opcional)<input name="instagram" placeholder="@usuario"></label>
        </div>
        <label>Web (opcional)<input name="web" type="url" maxlength="2048" placeholder="https://..."></label>
        </fieldset>
      </section>
      <section hidden>
        <h3 tabindex="-1">¿Qué querés anunciar?</h3>
        <label>Texto de la publicación<textarea name="texto" placeholder="Contá qué ofrecés y cómo aprovecharlo." rows="4" maxlength="2000" required></textarea></label>
        <label>Enlace de «Ver más» (opcional)
          <input name="enlace" type="url" maxlength="2048" placeholder="https://..." aria-describedby="ayuda-enlace"></label>
        <small id="ayuda-enlace">Pegá un enlace de Instagram, WhatsApp o tu sitio web. Si lo dejás vacío, el anuncio no tendrá botón.</small>
      </section>
      <section hidden>
        <h3 tabindex="-1">Sumá imágenes o un video</h3>
        <p id="limites">Todo es opcional. Usá JPG, PNG o WebP de hasta 10 MiB por imagen y MP4 de hasta 150 MiB.</p>
        <label>Logo de la marca<input type="file" name="logo"></label>
        <label>Fotos (hasta 10)<input type="file" name="fotos" multiple></label>
        <small>La primera será la portada. Para evitar recortes, usá fotos verticales de 1080 × 1350 px.</small>
        <label>Video<input type="file" name="video"></label>
      </section>
      <section hidden>
        <h3 tabindex="-1">¿Dónde y cuándo?</h3>
        <p>La cobertura de la ficha define dónde puede aparecer el anuncio. Dentro de esa zona podés destacar una ciudad en particular.</p>
        <div class="par">
          <label>Ciudad (opcional)<input name="ciudad" maxlength="120" placeholder="Ej. Rosario"></label>
          <label>Provincia (opcional)<input name="provincia" maxlength="120" placeholder="Ej. Santa Fe"></label>
        </div>
        <p>Sin fechas, la campaña comienza al ${admin ? 'publicar' : 'recibir la aprobación'} y no vence. Se usa la hora argentina.</p>
        <div class="par">
          <label>Inicio (opcional)<input type="date" name="inicio"></label>
          <label>Fin (opcional)<input type="date" name="fin"></label>
        </div>
      </section>
      <section hidden>
        <h3 tabindex="-1">Revisá tu publicación</h3>
        <p>Probá los botones y deslizá las fotos. Los enlaces abren el destino real. Esta prueba no suma métricas.</p>
        <div class="revision"></div>
        <p>${admin ? 'Al publicar, el anuncio participará en la rotación del Muro durante la vigencia elegida.' : 'MotoYa revisará tu solicitud antes de mostrarla en el Muro.'}</p>
      </section>
      <p class="error-paso" role="alert"></p>
      <div class="barra">
        <button type="button" hidden>Volver</button>
        <button type="submit" class="principal">Continuar</button>
      </div>`;
    const campos = form.elements;
    const datosFicha = form.querySelector('.datos-ficha');
    const region = form.querySelector('.region');
    for (const categoria of categorias)
      campos.categoria.add(new Option(categoria, categoria.toLowerCase().normalize('NFD').replace(/\p{M}/gu, '')));
    for (const provincia of provincias) {
      campos.provinciaSede.add(new Option(provincia, provincia));
      const etiqueta = nodo('label');
      const casilla = nodo('input');
      casilla.type = 'checkbox';
      casilla.name = 'region';
      casilla.value = provincia;
      etiqueta.append(casilla, provincia);
      region.append(etiqueta);
    }
    function mostrarZonas(cobertura) {
      campos.zonas.parentElement.hidden = cobertura !== 'local';
      region.hidden = cobertura !== 'regional';
    }
    campos.cobertura.onchange = () => mostrarZonas(campos.cobertura.value);
    function actualizarFichas() {
      const seleccion = campos.ficha.value;
      campos.ficha.options.length = 1;
      for (const ficha of fichas.values())
        campos.ficha.add(new Option([ficha.nombre, ficha.ciudad, ficha.id].filter(Boolean).join(' · '), ficha.id));
      if (seleccion && !fichas.has(seleccion))
        campos.ficha.add(new Option('Ficha no disponible', seleccion));
      campos.ficha.value = seleccion;
    }
    actualizarFichas();
    campos.ficha.onchange = () => {
      const ficha = fichas.get(campos.ficha.value);
      datosFicha.disabled = fichaFija || (!anuncio && !!ficha);
      campos.marca.value = ficha?.nombre ?? '';
      for (const campo of ['descripcion', 'categoria', 'whatsapp', 'instagram', 'web'])
        campos[campo].value = ficha?.[campo] ?? '';
      campos.sede.value = ficha?.ciudad ?? '';
      campos.provinciaSede.value = ficha?.provincia ?? '';
      campos.cobertura.value = ficha?.cobertura ?? 'local';
      campos.zonas.value = ficha?.cobertura === 'local' ? ficha.zonas.join(', ') : '';
      for (const casilla of campos.region)
        casilla.checked = ficha?.cobertura === 'regional' && ficha.zonas.includes(casilla.value);
      campos.cobertura.onchange();
    };
    if (anuncio) {
      if (anuncio.emprendimiento?.id) {
        campos.ficha.value = anuncio.emprendimiento.id;
        campos.ficha.onchange();
      } else {
        campos.sede.value = anuncio.ciudad ?? '';
        campos.provinciaSede.value = anuncio.provincia ?? '';
      }
      campos.marca.value = anuncio.emprendimiento?.nombre ?? anuncio.marca;
      for (const campo of ['texto', 'ciudad', 'provincia', 'inicio', 'fin', 'enlace'])
        form.elements[campo].value = anuncio[campo] ?? '';
      form.querySelector('.revision + p').textContent =
        admin ? 'Guardar conserva el estado de la campaña y sus estadísticas.' : 'MotoYa revisará tu solicitud.';
      form.querySelector('#limites').textContent +=
        ' Conservá o quitá los archivos actuales. Las nuevas fotos se agregan al final. Un logo o video nuevo reemplaza al anterior.';
    }
    for (const [campo, tipos] of Object.entries(formatos)) {
      const input = form.elements[campo];
      const actuales = nodo('div', null, 'medios-actuales');
      for (const medio of existentes.filter(m => m.campo === campo)) {
        const fila = nodo('div', null, 'barra');
        const mini = nodo(campo === 'video' ? 'video' : 'img');
        mini.src = medio.url;
        if (campo === 'video') mini.controls = true;
        else mini.alt = campo === 'logo' ? 'Logo actual' : 'Foto actual';
        const sacar = nodo('button', 'Quitar', 'quitar');
        sacar.type = 'button';
        sacar.onclick = () => {
          medio.quitado = !medio.quitado;
          mini.classList.toggle('descartado', medio.quitado);
          sacar.textContent = medio.quitado ? 'Restaurar' : 'Quitar';
        };
        fila.append(mini, sacar);
        actuales.append(fila);
      }
      if (actuales.childElementCount) input.parentElement.before(actuales);
      input.accept = Object.keys(tipos).join(',');
      input.setAttribute('aria-describedby', 'limites');
      const quitar = nodo('button', 'Quitar selección', 'quitar');
      quitar.type = 'button';
      quitar.hidden = true;
      input.onchange = () => { quitar.hidden = !input.files.length; };
      quitar.onclick = () => {
        input.value = '';
        quitar.hidden = true;
        input.focus();
      };
      input.parentElement.after(quitar);
    }
    const pasos = form.querySelectorAll('section');
    const indicadores = form.querySelectorAll('li');
    const atras = form.querySelector('.barra button');
    const siguiente = form.querySelector('.principal');
    const error = form.querySelector('.error-paso');
    const revision = form.querySelector('.revision');
    const urls = [];
    let paso = 0;

    function limpiar() {
      revision.replaceChildren();
      for (const url of urls) URL.revokeObjectURL(url);
      urls.length = 0;
    }
    function revisar({ datos, archivos }) {
      const muestra = vistaInteractiva(datos, archivos, urls);
      const resumen = nodo('div', null, 'datos-ads');
      detalleFicha(resumen, datos.emprendimiento, admin);
      const fecha = iso => iso.split('-').reverse().join('/');
      for (const [titulo, valor] of [
        ['Ubicación', [datos.ciudad, datos.provincia].filter(Boolean).join(', ') || 'Sin preferencia'],
        ['Inicio', datos.inicio ? fecha(datos.inicio) : admin ? 'Al publicar' : 'Al aprobarse'],
        ['Fin', datos.fin ? fecha(datos.fin) : 'Sin vencimiento'],
        ['Enlace', datos.enlace || 'Sin enlace'],
      ]) resumen.append(nodo('small', titulo), nodo('div', valor));
      for (const [indice, texto] of ['Editar ficha', 'Editar contenido', 'Editar archivos', 'Editar campaña'].entries()) {
        if (indice === 0 && datosFicha.disabled) continue;
        const editar = nodo('button', texto);
        editar.type = 'button';
        editar.onclick = () => mostrar(indice);
        resumen.append(editar);
      }
      revision.append(muestra, resumen);
    }
    function mostrar(indice, enfocar = true) {
      limpiar();
      paso = indice;
      pasos.forEach((seccion, i) => {
        seccion.hidden = i !== paso;
        indicadores[i].classList.toggle('completo', i < paso);
        if (i === paso) indicadores[i].setAttribute('aria-current', 'step');
        else indicadores[i].removeAttribute('aria-current');
      });
      error.textContent = '';
      atras.hidden = paso === 0;
      siguiente.textContent = ['Continuar', 'Continuar', 'Continuar', 'Vista previa', correccion ? 'Reenviar a revisión' : anuncio ? 'Guardar cambios' : admin ? 'Publicar' : 'Enviar solicitud'][paso];
      if (enfocar) pasos[paso].querySelector('h3').focus();
    }
    mostrar(0, false);
    atras.onclick = () => mostrar(paso - 1);
    form.onreset = () => {
      datosFicha.disabled = false;
      mostrarZonas('local');
      mostrar(0, false);
      form.querySelectorAll('.quitar').forEach(b => { b.hidden = true; });
    };
    form.onsubmit = event => {
      event.preventDefault();
      if (siguiente.disabled) return;
      for (const campo of pasos[paso].querySelectorAll('input, textarea, select')) {
        if (!campo.reportValidity()) return;
      }
      if (campos.ficha.value && !fichas.has(campos.ficha.value)) {
        mostrar(0);
        error.textContent = 'La ficha ya no está disponible. Elegí otra.';
        return;
      }
      const reutilizada = datosFicha.disabled && fichas.get(campos.ficha.value);
      if (paso === 4) {
        if (revision.querySelector('.muestra') && !revision.querySelector('dialog[open]'))
          return enviar(() => validar(form, 4, existentes, reutilizada), anuncio);
        return;
      }
      try {
        const contenido = validar(form, paso, existentes, reutilizada);
        mostrar(paso + 1);
        if (paso === 4) revisar(contenido);
      } catch (e) {
        if (!(e instanceof Aviso)) throw e;
        error.textContent = e.message;
      }
    };
    return { form, limpiar, actualizarFichas };
  }

  function validar(form, paso, existentes, reutilizada) {
    const datos = { logo: null, video: null, fotos: [] };
    for (const campo of ['marca', 'texto', 'ciudad', 'provincia', 'inicio', 'fin', 'enlace'])
      datos[campo] = form.elements[campo].value.trim() || null;
    if (!datos.marca) throw new Aviso('Completá la marca.');
    datos.emprendimiento = leerFicha(form.elements, datos.marca, reutilizada);
    if (paso === 0) return;
    if (!datos.texto) throw new Aviso('Completá el texto.');
    if (datos.enlace && !enlaceSeguro(datos.enlace))
      throw new Aviso('Usá un enlace HTTPS sin credenciales.');
    if (paso === 1) return;
    if (paso >= 3 && datos.inicio && datos.fin && datos.fin < datos.inicio)
      throw new Aviso('La fecha de fin no puede ser anterior al inicio.');
    const archivos = existentes.filter(m => !m.quitado &&
      (m.campo === 'fotos' || !form.elements[m.campo].files.length));
    for (const {campo, ruta} of archivos) {
      if (campo === 'fotos') datos.fotos.push(ruta);
      else datos[campo] = ruta;
    }
    if (datos.fotos.length + form.elements.fotos.files.length > 10) throw new Aviso('Seleccioná hasta 10 fotos.');
    for (const [campo, tipos] of Object.entries(formatos)) {
      for (const archivo of form.elements[campo].files) {
        const limite = campo === 'video' ? 150 : 10;
        if (
          !Object.hasOwn(tipos, archivo.type) ||
          !archivo.size ||
          archivo.size > limite * 1024 ** 2
        )
          throw new Aviso(
            `Revisá el formato y el tamaño de ${archivo.name} (máximo ${limite} MiB).`,
          );
        archivos.push({ campo, archivo, extension: tipos[archivo.type] });
      }
    }
    return { datos, archivos };
  }

  function sinPermiso(error) {
    return (
      ['42501', 'PGRST303'].includes(error.code) ||
      [401, 403].includes(Number(error.statusCode ?? error.status))
    );
  }

  window.crearBanco = ({ cliente, cuenta, contenedor, admin, crear, alPintar }) => {
    let destruido = false;
    let ocupado = false;
    let originales = [];
    const estado = nodo('p', '', 'estado-banco');
    estado.setAttribute('role', 'status');
    estado.tabIndex = -1;
    const alta = nodo(admin ? 'div' : 'details', null, 'creacion');
    const enviar = (leer, anuncio) => ejecutar(() => guardar(leer, anuncio),
      anuncio ? (admin ? 'Cambios guardados.' : 'Solicitud reenviada. Quedó pendiente de revisión.') : admin ? 'Publicación creada.' : 'Solicitud enviada.');
    const fichas = new Map();
    const { form, limpiar, actualizarFichas } = formulario(admin, enviar, fichas);
    let borrador = false;
    form.addEventListener('input', () => { borrador = true; });
    form.addEventListener('reset', () => { borrador = false; });
    function mostrarAlta(abierta) {
      if (!abierta) form.querySelector('video')?.pause();
      if (admin) {
        alta.hidden = !abierta;
        crear.setAttribute('aria-expanded', String(abierta));
        if (abierta) form.querySelector('section:not([hidden]) h3').focus();
      } else alta.open = abierta;
    }
    if (admin) {
      alta.id = 'alta-ads';
      mostrarAlta(false);
      crear.onclick = () => {
        if (ocupado || destruido) return;
        if (edicion) {
          if (!confirm('¿Descartar la edición en curso para crear una publicación?')) return;
          cerrarEdicion();
        }
        mostrarAlta(alta.hidden);
      };
    } else {
      alta.append(nodo('summary', 'Nueva solicitud'));
      alta.ontoggle = () => {
        if (!alta.open) form.querySelector('video')?.pause();
      };
    }
    alta.append(form);
    const lista = nodo('div', null, 'publicaciones');
    const resumen = nodo('div', null, 'panel-resumen');
    const anunciantes = nodo('div', null, 'panel-anunciantes');
    const directorio = admin && window.crearAnunciantes({
      cliente, anunciantes, nodo, iconoAccion, abrirAnuncio, estadoActual, categorias, provincias,
    });
    const campanas = nodo('div', null, 'panel-campanas');
    const estadisticas = nodo('details', null, 'panel-estadisticas');
    let catalogo = new Map();
    if (admin) contenedor.append(estado, resumen, anunciantes, campanas, estadisticas);
    else {
      const barra = nodo('div', null, 'barra');
      const actualizar = nodo('button', 'Actualizar');
      actualizar.onclick = () => cargar();
      barra.append(nodo('h2', 'Mis solicitudes'), actualizar);
      contenedor.append(barra, estado);
    }
    const editor = nodo('div', null, 'editor-ads');
    let edicion;
    editor.hidden = true;
    contenedor.append(editor, alta, lista);

    function cerrarEdicion() {
      edicion?.limpiar();
      edicion = undefined;
      editor.replaceChildren();
      editor.hidden = true;
      if (!alta.isConnected && !destruido) editor.after(alta);
    }

    function previsualizar(a, medios) {
      const dialogo = nodo('dialog', null, 'previa-banco');
      dialogo.setAttribute('aria-label', `Vista previa de ${a.marca}`);
      const barra = nodo('div', null, 'barra');
      const cerrar = nodo('button', 'Cerrar');
      cerrar.onclick = () => dialogo.close();
      dialogo.onclose = () => dialogo.remove();
      barra.append(nodo('strong', a.codigo), cerrar);
      const datos = { ...a, enlace: enlaceSeguro(a.enlace) ? a.enlace : null };
      dialogo.append(barra, vistaInteractiva(datos, medios, []));
      contenedor.append(dialogo);
      dialogo.showModal();
    }

    async function abrirAnuncio(a, previa = false) {
      if (ocupado || destruido || (!previa && edicion && !confirm('¿Descartar la edición en curso?'))) return;
      const medios = [];
      for (const campo of Object.keys(formatos)) {
        const rutas = campo === 'fotos' ? a.fotos || [] : [a[campo]];
        for (const ruta of rutas) if (ruta) medios.push({campo, ruta});
      }
      ocupado = true;
      estado.textContent = 'Abriendo campaña…';
      try {
        if (medios.length) {
          const {data, error} = await cliente.storage.from('ads').createSignedUrls(medios.map(m => m.ruta), 1800);
          if (error || medios.some((m, i) => !data?.[i]?.signedUrl)) throw new Aviso('No se pudieron cargar los archivos actuales. Volvé a intentar.');
          medios.forEach((m, i) => { m.url = data[i].signedUrl; });
        }
        if (destruido) return;
        estado.textContent = '';
        if (previa) return previsualizar(a, medios);
        cerrarEdicion();
        edicion = formulario(admin, enviar, fichas, a, medios);
        edicion.id = a.id;
        const barra = nodo('div', null, 'barra');
        const cancelar = nodo('button', 'Cancelar edición');
        cancelar.onclick = cerrarEdicion;
        barra.append(nodo('h3', [admin ? 'Editar' : 'Corregir solicitud', a.marca, a.codigo].filter(Boolean).join(' · ')), cancelar);
        editor.append(barra);
        if (!admin && a.motivo) editor.append(nodo('p', `Motivo del rechazo: ${a.motivo}`, 'motivo-ads'));
        editor.append(edicion.form);
        mostrarAlta(false);
        alta.remove();
        editor.hidden = false;
        if (admin) document.querySelector('#navegacion [data-vista="banco"]').click();
        edicion.form.querySelector('section h3').focus();
      } catch (e) {
        estado.textContent = e instanceof Aviso ? e.message : 'No pudimos abrir la campaña.';
        estado.focus();
      } finally {
        ocupado = false;
      }
    }

    async function guardar(leer, anuncio) {
      const { datos, archivos: todos } = leer();
      const archivos = todos.filter(a => a.archivo);
      const subidos = [];
      let enviando = false;
      try {
        for (const { campo, archivo, extension } of archivos) {
          estado.textContent = `Subiendo archivo ${subidos.length + 1} de ${archivos.length}…`;
          const ruta = `${cuenta}/${crypto.randomUUID()}.${extension}`;
          const { error } = await cliente.storage.from('ads').upload(ruta, archivo);
          if (error) throw error;
          subidos.push(ruta);
          if (destruido) throw new Aviso('Carga interrumpida.');
          if (campo === 'fotos') datos.fotos.push(ruta);
          else datos[campo] = ruta;
        }
        estado.textContent = 'Guardando…';
        enviando = true;
        if (anuncio) {
          if (!admin && !anuncio.puede_editar_ficha)
            datos.emprendimiento = { id: anuncio.emprendimiento.id };
          await cliente.rpc(admin ? 'editar_anuncio' : 'reenviar_anuncio',
            {anuncio: anuncio.id, version: anuncio.version, datos}).throwOnError();
        } else {
          await cliente.rpc('guardar_anuncio', { datos }).throwOnError();
        }
      } catch (error) {
        // Ante un corte de red después del RPC podría haberse confirmado la operación.
        const rechazo = sinPermiso(error) || /^(22|23|40001|PGRST)/.test(error.code);
        if (subidos.length && (!enviando || rechazo)) {
          try {
            const resultado = await cliente.storage.from('ads').remove(subidos);
            if (resultado.error) throw resultado.error;
          } catch {
            throw new Aviso(
              'No se guardó la publicación. No pudimos confirmar la limpieza de los archivos. Verificá tu sesión.',
            );
          }
        }
        if (error.code === '40001') throw new Aviso('La campaña cambió en otra sesión. Actualizá la lista y volvé a abrirla para editar.');
        if (error.code === '22023' && /Zonas inválidas|Ubicación inválida/.test(error.message))
          throw new Aviso('Revisá la ciudad y las zonas en Editar ficha. Para cobertura local deben pertenecer a la provincia elegida.');
        if (!enviando && !sinPermiso(error))
          throw new Aviso('No se pudieron subir los archivos. No se envió la publicación.');
        if (enviando && !rechazo)
          throw new Aviso('No pudimos confirmar el envío. Actualizá la lista antes de reintentar.');
        throw error;
      }
      if (anuncio) return cerrarEdicion();
      form.reset();
      mostrarAlta(false);
    }

    function adjuntos(a) {
      const detalles = nodo('details', null, 'adjuntos');
      const rutas = [a.logo, ...(a.fotos || []), a.video].filter(Boolean);
      const visor = nodo('div');
      detalles.append(nodo('summary', `Ver archivos (${rutas.length})`), visor);
      detalles.ontoggle = async () => {
        if (!detalles.open || destruido) {
          visor.replaceChildren();
          return;
        }
        visor.textContent = 'Cargando archivos…';
        try {
          const { data, error } = await cliente.storage.from('ads').createSignedUrls(rutas, 600);
          if (error) throw error;
          if (destruido || !detalles.open) return;
          visor.replaceChildren(
            ...rutas.map((ruta, i) => {
              const url = data[i]?.signedUrl;
              if (!url) return nodo('p', 'Archivo no disponible.');
              const video = ruta === a.video;
              const medio = nodo(video ? 'video' : 'img');
              if (video) {
                medio.controls = true;
                medio.preload = 'metadata';
                medio.setAttribute('aria-label', `Video de ${a.marca}`);
              } else medio.alt = `${ruta === a.logo ? 'Logo' : 'Foto'} de ${a.marca}`;
              medio.src = url;
              return medio;
            }),
          );
        } catch {
          visor.textContent = 'No pudimos abrir los archivos. Cerrá y volvé a intentar.';
        }
      };
      return detalles;
    }

    function estadoActual(a) {
      if (a.estado !== 'activo') return a.estado;
      const hoy = new Date(Date.now() - 3 * 3_600_000).toISOString().slice(0, 10);
      if (a.inicio && a.inicio > hoy) return 'programado';
      if (a.fin && a.fin < hoy) return 'finalizado';
      return 'activo';
    }

    function iconoAccion(nombre, clase, dibujo, accion) {
      const boton = nodo('button', null, clase);
      boton.title = nombre;
      boton.setAttribute('aria-label', nombre);
      boton.innerHTML = `<svg width="21" height="21" viewBox="0 0 24 24" fill="currentColor" fill-rule="evenodd" aria-hidden="true">${dibujo}</svg>`;
      boton.onclick = accion;
      return boton;
    }

    function tablaAnuncios(datos) {
      const tabla = nodo('table', null, 'tabla-ads');
      const cabecera = tabla.createTHead().insertRow();
      for (const titulo of ['ID', 'Título', 'Impresiones', 'Clicks', 'Editar', 'Previsualizar', 'Switch', 'Borrar']) {
        const columna = nodo('th', titulo);
        columna.scope = 'col';
        cabecera.append(columna);
      }
      const cuerpo = tabla.createTBody();
      for (const a of datos) {
        const fila = cuerpo.insertRow();
        fila.insertCell().textContent = a.codigo;
        const titulo = fila.insertCell();
        titulo.append(nodo('strong', a.marca), nodo('small', estadoActual(a)));
        if (a.estado === 'rechazado' && a.motivo) {
          const detalle = nodo('details');
          detalle.append(nodo('summary', 'Motivo'), nodo('p', a.motivo, 'motivo-ads'));
          titulo.append(detalle);
        }
        for (const valor of [a.impresiones, a.clics]) {
          const celda = fila.insertCell();
          celda.dataset.indicador = cabecera.cells[celda.cellIndex].textContent;
          celda.textContent = Number(valor ?? 0).toLocaleString('es-AR');
        }
        const editar = nodo('button', 'Editar', 'editar-ads');
        editar.setAttribute('aria-label', `Editar ${a.codigo}`);
        editar.onclick = () => abrirAnuncio(a);
        const editable = ['activo', 'pausado'].includes(a.estado);
        const celdaEditar = fila.insertCell();
        if (editable) celdaEditar.append(editar);
        fila.insertCell().append(iconoAccion(`Previsualizar ${a.codigo}`, 'ojo-ads',
          '<path d="M.5 12Q4 4 12 4t11.5 8Q20 20 12 20T.5 12ZM17 12a5 5 0 1 0-10 0 5 5 0 1 0 10 0Z"/><circle cx="12" cy="12" r="3"/>',
          () => abrirAnuncio(a, true)));
        const control = fila.insertCell();
        const activa = a.estado === 'activo';
        if (editable) control.append(window.interruptorCampana(`${a.marca} · ${a.codigo}`, activa, () => ejecutar(
          () => cliente.rpc('gestionar_anuncio', {
            anuncio: a.id, accion: activa ? 'pausar' : 'activar',
          }).throwOnError(), activa ? 'Campaña apagada.' : 'Campaña encendida.',
        )));
        fila.insertCell().append(iconoAccion(`Borrar ${a.codigo}`, 'quitar papelera-ads',
          '<path d="M3 5a1 1 0 0 1 1-1h4l1.5-2h5L16 4h4a1 1 0 0 1 1 1v2H3ZM5 8.5h14l-.9 12A1.6 1.6 0 0 1 16.5 22h-9a1.6 1.6 0 0 1-1.6-1.5ZM9 11v8h1.5v-8Zm4.5 0v8H15v-8Z"/>',
          () => {
            if (!confirm(`¿Borrar la publicación «${a.marca}» (${a.codigo}) y sus estadísticas? Si participa en una prueba A/B, se interrumpe y su informe se conserva hasta 90 días desde el inicio. Esta acción no se puede deshacer.`)) return;
            return ejecutar(async () => {
              await cliente.rpc('gestionar_anuncio', { anuncio: a.id, accion: 'quitar' }).throwOnError();
              if (edicion?.id === a.id) cerrarEdicion();
            }, 'Publicación borrada.');
          }));
      }
      return tabla;
    }

    function pedirMotivo(a, articulo) {
      if (ocupado || destruido) return;
      const dialogo = nodo('dialog', null, 'rechazo-ads');
      dialogo.setAttribute('aria-labelledby', 'titulo-rechazo');
      const titulo = nodo('h3', `Rechazar solicitud de ${a.marca}`);
      titulo.id = 'titulo-rechazo';
      const form = nodo('form');
      const etiqueta = nodo('label', 'Motivo del rechazo');
      const campo = nodo('textarea');
      campo.rows = 4;
      campo.required = true;
      campo.minLength = 5;
      campo.maxLength = 500;
      campo.placeholder = 'Ej. La foto está borrosa. Subí una donde se vea el producto.';
      campo.oninput = () => campo.setCustomValidity('');
      etiqueta.append(campo);
      const cancelar = nodo('button', 'Cancelar');
      cancelar.type = 'button';
      cancelar.onclick = () => dialogo.close();
      const barra = nodo('div', null, 'barra');
      barra.append(cancelar, nodo('button', 'Confirmar rechazo', 'quitar'));
      form.append(titulo, nodo('p', 'El solicitante verá este mensaje. Explicá qué debe corregir en 5 a 500 caracteres.'), etiqueta, barra);
      form.onsubmit = async event => {
        event.preventDefault();
        const motivo = campo.value.trim();
        campo.setCustomValidity([...motivo].length < 5 ? 'Escribí al menos 5 caracteres.' : '');
        if (!campo.reportValidity() || ocupado || destruido) return;
        await ejecutar(async () => {
          await cliente.rpc('rechazar_anuncio', { anuncio:a.id, motivo, version:a.version }).throwOnError();
          if (!destruido) dialogo.close();
        }, 'Solicitud rechazada. El motivo está disponible en Mis solicitudes.');
        if (dialogo.open) {
          if (!lista.contains(articulo)) return dialogo.close();
          error.textContent = estado.textContent;
        }
      };
      const error = nodo('p', '', 'quitar');
      error.setAttribute('role', 'alert');
      form.append(error);
      dialogo.onclose = () => dialogo.remove();
      dialogo.append(form);
      contenedor.append(dialogo);
      dialogo.showModal();
      campo.focus();
    }

    function publicacion(a, acciones = []) {
      const articulo = nodo('article');
      const info = nodo('div');
      info.append(
        nodo('h3', a.marca),
        nodo('strong', estadoActual(a), estadoActual(a) === 'activo' ? 'activa' : ''),
        nodo('p', a.texto),
      );
      if (a.ciudad || a.provincia)
        info.append(nodo('p', [a.ciudad, a.provincia].filter(Boolean).join(', ')));
      if (a.inicio || a.fin)
        info.append(nodo('p', `Desde ${a.inicio || 'ahora'} hasta ${a.fin || 'sin límite'}`));
      info.append(nodo('small', a.codigo));
      if (a.estado === 'rechazado' && a.motivo)
        info.append(nodo('p', `Motivo del rechazo: ${a.motivo}`, 'motivo-ads'));
      if (admin) info.append(nodo('small', `Solicitante: ${a.solicitante}`));
      if (admin && a.estado === 'pendiente' && a.version > 1)
        info.append(nodo('strong', `Reenviada · versión ${a.version}`));
      detalleFicha(info, a.emprendimiento, admin);
      if (enlaceSeguro(a.enlace)) {
        const enlace = nodo('a', a.enlace);
        enlace.href = a.enlace;
        enlace.rel = 'noopener noreferrer';
        enlace.target = '_blank';
        info.append(enlace);
      }
      if (a.logo || a.fotos?.length || a.video) info.append(adjuntos(a));
      articulo.append(info);
      const barra = nodo('div', null, 'barra');
      if (!admin && a.estado === 'rechazado' && Number.isInteger(a.version) && a.emprendimiento?.propietario === cuenta) {
        const corregir = nodo('button', 'Corregir y reenviar', 'principal');
        corregir.onclick = () => abrirAnuncio(a);
        barra.append(corregir);
      }
      for (const accion of acciones) {
        const quitar = accion === 'quitar' || accion === 'rechazar';
        const titulo = accion[0].toUpperCase() + accion.slice(1);
        const boton = nodo('button', titulo, quitar ? 'quitar' : 'principal');
        boton.setAttribute('aria-label', `${titulo} publicación de ${a.marca}`);
        boton.onclick = () => {
          if (accion === 'rechazar') return pedirMotivo(a, articulo);
          return ejecutar(
            () => cliente.rpc('aprobar_anuncio', { anuncio: a.id, version:a.version }).throwOnError(),
            'Solicitud aprobada.',
          );
        };
        barra.append(boton);
      }
      if (barra.childElementCount) articulo.append(barra);
      return articulo;
    }

    function pintar(datos) {
      if (!admin) datos = datos.filter(a => a.solicitante === cuenta);
      fichas.clear();
      for (const { emprendimiento: ficha } of datos) {
        if (ficha?.id && (admin || ficha.propietario === cuenta)) fichas.set(ficha.id, ficha);
      }
      actualizarFichas();
      edicion?.actualizarFichas();
      if (!admin) {
        alPintar?.(datos);
        lista.replaceChildren(...datos.map((a) => publicacion(a)));
        if (!datos.length) lista.append(nodo('p', 'Todavía no tenés solicitudes.'));
        return;
      }
      const pendientes = datos.filter((a) => a.estado === 'pendiente');
      const revisadas = datos.filter((a) => a.estado !== 'pendiente');
      const aprobadas = datos.filter((a) => ['activo', 'pausado'].includes(a.estado));
      catalogo = new Map(aprobadas.map(a => [a.id, a]));
      lista.replaceChildren(
        nodo('h3', `Solicitudes pendientes (${pendientes.length})`),
        ...pendientes.map((a) => publicacion(a, ['aprobar', 'rechazar'])),
        nodo('h3', 'Publicaciones revisadas'),
        revisadas.length ? tablaAnuncios(revisadas) : nodo('p', 'No hay publicaciones revisadas.'),
      );
      campanas.replaceChildren(
        nodo('h3', 'Campañas del banco'),
        ...(aprobadas.length ? [tablaAnuncios(aprobadas)] : []),
      );
      if (!aprobadas.length) campanas.append(nodo('p', 'No hay campañas del banco.'));

      const todas = [...aprobadas, ...originales];
      const activas = todas.filter((a) => estadoActual(a) === 'activo' || a.activa).length;
      const marcas = new Map();
      for (const a of [...datos, ...originales]) {
        const clave = a.emprendimiento?.id ?? `marca:${a.marca.trim().toLocaleLowerCase('es-AR')}`;
        if (!marcas.has(clave)) marcas.set(clave, []);
        marcas.get(clave).push(a);
      }
      resumen.replaceChildren();
      for (const [nombre, cantidad] of [
        ['Solicitudes pendientes', pendientes.length],
        ['Anunciantes', marcas.size],
        ['Campañas activas', activas],
        ['Campañas pausadas', todas.filter(a => a.estado === 'pausado' || a.activa === false).length],
        ['Campañas programadas', aprobadas.filter(a => estadoActual(a) === 'programado').length],
        ['Campañas finalizadas', aprobadas.filter(a => estadoActual(a) === 'finalizado').length],
      ]) {
        const indicador = nodo('div');
        indicador.append(nodo('strong', cantidad), nodo('p', nombre));
        resumen.append(indicador);
      }
      directorio.pintar(marcas);
      estadisticas.replaceChildren(nodo('summary', 'Acumulados desde la creación · sin filtro de fechas'),
        nodo('p', 'Estos contadores incluyen actividad anterior al historial. El alcance suma lectores únicos de cada día.'));
      for (const a of todas) {
        const fila = nodo('article');
        const info = nodo('div');
        info.append(
          nodo('h3', a.marca),
          nodo('p', a.estado ? `Banco · ${a.texto}` : 'Promoción del Muro'),
        );
        fila.append(
          info,
          nodo(
            'strong',
            `${a.impresiones} impresiones · ${a.alcance} de alcance diario acumulado · ${a.clics} clics`,
          ),
        );
        estadisticas.append(fila);
      }
      if (!todas.length) estadisticas.append(nodo('p', 'Todavía no hay campañas.'));
    }

    async function ejecutar(accion, mensaje = '') {
      if (ocupado || destruido) return;
      ocupado = true;
      const controles = contenedor.querySelectorAll('input, textarea, select, button');
      controles.forEach((el) => {
        el.disabled = true;
      });
      estado.textContent = accion ? 'Guardando…' : 'Actualizando…';
      let guardado = false;
      try {
        if (accion) {
          await accion();
          if (destruido) return;
          guardado = true;
        }
        const { data } = await cliente.rpc('banco_anuncios', { propias: !admin }).throwOnError();
        if (destruido) return;
        pintar(data);
        estado.textContent = mensaje;
      } catch (error) {
        if (destruido) return;
        if (sinPermiso(error)) {
          catalogo.clear();
          alPintar?.([]);
          cerrarEdicion();
          fichas.clear();
          if (form.elements.ficha.value) form.reset();
          actualizarFichas();
          for (const vista of [lista, resumen, anunciantes, campanas, estadisticas])
            vista.replaceChildren();
          estado.textContent = `${guardado ? mensaje + ' ' : ''}Sin permiso para esta operación. Verificá tu sesión.`;
        } else if (error.code === '40001') {
          estado.textContent = 'La solicitud cambió. Tocá Actualizar y revisá la última versión antes de decidir.';
        } else if (guardado) {
          lista.replaceChildren();
          campanas.replaceChildren();
          estado.textContent = `${mensaje} Tocá Actualizar para recuperar la lista.`;
        } else {
          estado.textContent =
            error instanceof Aviso
              ? error.message
              : 'No pudimos completar la operación. Revisá los datos y actualizá antes de reintentar.';
        }
      } finally {
        ocupado = false;
        controles.forEach((el) => {
          el.disabled = false;
        });
        if (!destruido && estado.textContent) estado.focus();
      }
    }

    function cargar(promociones = originales) {
      originales = promociones;
      return ejecutar();
    }
    function destruir() {
      destruido = true;
      catalogo.clear();
      if (crear) crear.onclick = null;
      cerrarEdicion();
      limpiar();
      contenedor.replaceChildren();
    }
    function crearConFicha(id) {
      if (ocupado || destruido || (id && !fichas.has(id))) return;
      if ((edicion || borrador || form.elements.ficha.value) &&
          !confirm('¿Descartar el borrador o la edición en curso y empezar una publicación?')) return;
      cerrarEdicion();
      form.reset();
      form.elements.ficha.value = id;
      form.elements.ficha.onchange();
      document.querySelector('#navegacion [data-vista="banco"]').click();
      mostrarAlta(true);
    }
    function variantes() {
      return [...catalogo.values()].filter(a =>
        a.emprendimiento?.id && estadoActual(a) === 'activo' && enlaceSeguro(a.enlace));
    }
    return { cargar, destruir, pieza: id => catalogo.get(id), abrirAnuncio, variantes, crearConFicha,
      cargarLogos: directorio?.cargarLogos };
  };
})();
