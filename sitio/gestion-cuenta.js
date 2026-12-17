(() => {
  // El servidor local nunca debe solicitar una baja en el proyecto con cuentas reales.
  const proyecto = location.origin === 'https://motosargentina.com'
    ? 'scjyqfnercafrgpzcsom'
    : 'dymrcirmlvkwwowwixls';
  const form = document.querySelector('#cuenta');
  const { solicitud, confirmacion, accion, email, codigo, confirmo } = form.elements;
  const estado = document.querySelector('#estado');
  const acciones = {
    desactivar: 'Desactivar mi cuenta por 360 días',
    eliminar: 'Eliminar mi cuenta definitivamente',
    recuperar: 'Recuperar mi cuenta',
  };
  let pedido;
  let ocupado = false;

  function mostrarPaso() {
    solicitud.hidden = solicitud.disabled = Boolean(pedido);
    confirmacion.hidden = confirmacion.disabled = !pedido;
    codigo.value = '';
    confirmo.checked = false;
    estado.textContent = '';
  }

  document.querySelector('#volver').addEventListener('click', () => {
    pedido = undefined;
    mostrarPaso();
    email.focus();
  });

  form.addEventListener('submit', async (event) => {
    event.preventDefault();
    if (ocupado) return;
    const datos = pedido
      ? { ...pedido, codigo: codigo.value }
      : { accion: accion.value, email: email.value.trim() };
    ocupado = true;
    const paso = pedido ? confirmacion : solicitud;
    paso.disabled = true;
    estado.textContent = 'Procesando…';
    try {
      const respuesta = await fetch(`https://${proyecto}.supabase.co/functions/v1/gestion-cuenta`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(datos),
        redirect: 'error',
        signal: AbortSignal.timeout(20000),
      });
      // La primera respuesta no debe revelar si el mail está registrado.
      if (!pedido && respuesta.ok) {
        pedido = datos;
        mostrarPaso();
        document.querySelector('#aviso').textContent =
          `Si la solicitud corresponde, recibirás un código en ${pedido.email}. Vence en 10 minutos.`;
        document.querySelector('#eleccion').textContent = pedido.accion === 'eliminar'
          ? 'Confirmo que quiero eliminar mi cuenta ahora y que no podré recuperarla.'
          : `Confirmo mi elección: ${acciones[pedido.accion]}.`;
        document.querySelector('#confirmar').textContent = acciones[pedido.accion];
        codigo.focus();
      } else if (pedido && respuesta.ok && (await respuesta.json()).ok === true) {
        form.reset();
        form.hidden = true;
        estado.textContent = {
          desactivar: 'Cuenta desactivada. Tenés 360 días para recuperarla desde esta página.',
          eliminar: 'Tu cuenta se eliminó definitivamente.',
          recuperar: 'Cuenta recuperada. Ya podés entrar a MotoYa.',
        }[pedido.accion];
        estado.focus();
      } else {
        estado.textContent = 'No pudimos confirmar la operación. Revisá los datos o pedí otro código.';
        estado.focus();
      }
    } catch {
      estado.textContent = 'No pudimos comprobar el resultado. Revisá tu conexión o escribí a soporte.';
      estado.focus();
    } finally {
      paso.disabled = paso.hidden;
      ocupado = false;
    }
  });
  mostrarPaso();
  form.hidden = false;
})();
