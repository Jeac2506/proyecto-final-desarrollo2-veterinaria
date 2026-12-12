(function () {
  document.addEventListener('DOMContentLoaded', iniciarAgenda);

  function iniciarAgenda() {
    const form = document.getElementById('form-cita');
    if (!form) return;

    const pacienteSelect = document.getElementById('cita-paciente');
    const citaIdInput = document.getElementById('cita-id');
    const fechaInput = document.getElementById('cita-fecha');
    const horaInicioInput = document.getElementById('cita-hora-inicio');
    const horaFinInput = document.getElementById('cita-hora-fin');
    const veterinarioSelect = document.getElementById('cita-veterinario');
    const motivoInput = document.getElementById('cita-motivo');
    const alerta = document.getElementById('alerta-cita');
    const titulo = document.getElementById('form-cita-titulo');
    const guardarButton = document.getElementById('btn-guardar-cita');
    const cancelarEdicionButton = document.getElementById('btn-cancelar-cita');
    const tabla = document.getElementById('tabla-citas-body');
    const busquedaInput = document.getElementById('busqueda-cita');
    const filtroFechaInput = document.getElementById('filtro-fecha');
    const filtroVetSelect = document.getElementById('filtro-veterinario');
    const filtroEstadoSelect = document.getElementById('filtro-estado');
    const limpiarFiltrosBtn = document.getElementById('btn-limpiar-filtros');
    const restaurarDatosBtn = document.getElementById('btn-restaurar-datos');

    const hoy = obtenerFechaHoy();
    fechaInput.value = hoy;
    filtroFechaInput.value = hoy;

    function cargarSelectorPacientes() {
      const seleccionActual = pacienteSelect.value;
      pacienteSelect.innerHTML = '<option value="">Seleccione un paciente...</option>';
      VetState.getPacientes().forEach(paciente => {
        const option = document.createElement('option');
        option.value = paciente.id;
        option.textContent = `${paciente.nombre} (${paciente.especie}) - ${paciente.dueno}`;
        pacienteSelect.appendChild(option);
      });
      if (seleccionActual) {
        pacienteSelect.value = seleccionActual;
      }
    }

    cargarSelectorPacientes();

    function mostrarAlerta(mensaje, tipo) {
      alerta.textContent = mensaje;
      alerta.className = `alert visible alert-${tipo}`;
    }

    function ocultarAlerta() {
      alerta.textContent = '';
      alerta.className = 'alert';
    }

    function limpiarFormulario() {
      form.reset();
      citaIdInput.value = '';
      fechaInput.value = hoy;
      titulo.textContent = 'Agendar Nueva Cita';
      guardarButton.textContent = 'Confirmar Cita';
      cancelarEdicionButton.style.display = 'none';
    }

    function renderizarAgenda() {
      const citas = VetState.getCitas();
      const pacientes = VetState.getPacientes();
      const nombresPacientes = new Map(
        pacientes.map(paciente => [paciente.id, `${paciente.nombre} - ${paciente.dueno}`])
      );
      const consulta = busquedaInput.value.trim().toLocaleLowerCase();
      const fechaFiltro = filtroFechaInput.value;
      const vetFiltro = filtroVetSelect ? filtroVetSelect.value : '';
      const estadoFiltro = filtroEstadoSelect ? filtroEstadoSelect.value : '';

      const visibles = citas.filter(cita => {
        if (fechaFiltro && cita.fecha !== fechaFiltro) return false;
        if (vetFiltro && cita.veterinario !== vetFiltro) return false;
        if (estadoFiltro && cita.estado !== estadoFiltro) return false;
        const paciente = nombresPacientes.get(cita.pacienteId) || '';
        const texto = `${paciente} ${cita.veterinario} ${cita.motivo}`.toLocaleLowerCase();
        return !consulta || texto.includes(consulta);
      });

      tabla.replaceChildren();
      if (visibles.length === 0) {
        const fila = document.createElement('tr');
        const celda = document.createElement('td');
        celda.colSpan = 6;
        celda.textContent = 'No hay citas para los filtros seleccionados.';
        fila.appendChild(celda);
        tabla.appendChild(fila);
      }

      visibles.forEach(cita => {
        const fila = document.createElement('tr');
        const valores = [
          cita.fecha,
          `${cita.horaInicio} - ${cita.horaFin}`,
          nombresPacientes.get(cita.pacienteId) || 'Paciente no encontrado',
          cita.veterinario,
          cita.estado === 'Cancelada' ? `${cita.motivo} (Cancelada)` : cita.motivo
        ];

        valores.forEach(valor => {
          const celda = document.createElement('td');
          celda.textContent = valor;
          fila.appendChild(celda);
        });

        const acciones = document.createElement('td');
        if (cita.estado !== 'Cancelada') {
          acciones.appendChild(crearBotonAccion('Editar', 'editar', cita.id, 'btn btn-outline btn-sm'));
          acciones.appendChild(crearBotonAccion('Cancelar', 'cancelar', cita.id, 'btn btn-secondary btn-sm'));
        } else {
          acciones.textContent = 'Sin acciones';
        }
        fila.appendChild(acciones);
        tabla.appendChild(fila);
      });

      document.getElementById('kpi-citas-hoy').textContent = citas.filter(cita =>
        cita.fecha === hoy && cita.estado === 'Confirmada'
      ).length;
      document.getElementById('kpi-total-pacientes').textContent = pacientes.length;
    }

    function crearBotonAccion(texto, accion, id, clases) {
      const boton = document.createElement('button');
      boton.type = 'button';
      boton.className = clases;
      boton.textContent = texto;
      boton.dataset.action = accion;
      boton.dataset.id = id;
      return boton;
    }

    function generarId(citas) {
      let id = `CIT-${Date.now()}`;
      let consecutivo = 1;
      while (citas.some(cita => cita.id === id)) {
        id = `CIT-${Date.now()}-${consecutivo}`;
        consecutivo += 1;
      }
      return id;
    }

    form.addEventListener('submit', event => {
      event.preventDefault();
      const citas = VetState.getCitas();
      const id = citaIdInput.value;
      const citaExistente = citas.find(cita => cita.id === id);

      if (id && !citaExistente) {
        mostrarAlerta('No se encontró la cita que intenta editar. Actualice la agenda e inténtelo de nuevo.', 'error');
        limpiarFormulario();
        return;
      }

      if (!VetState.existePaciente(pacienteSelect.value)) {
        mostrarAlerta('El paciente seleccionado no existe en el directorio. Regístrelo primero en Pacientes y Dueños.', 'error');
        return;
      }

      const cita = {
        id: citaExistente ? citaExistente.id : generarId(citas),
        pacienteId: pacienteSelect.value,
        veterinario: veterinarioSelect.value,
        fecha: fechaInput.value,
        horaInicio: horaInicioInput.value,
        horaFin: horaFinInput.value,
        motivo: motivoInput.value,
        estado: 'Confirmada'
      };
      const resultado = ReglasCitas.validarCita(cita, citas);

      if (!resultado.valido) {
        mostrarAlerta(resultado.errores.join(' '), 'error');
        return;
      }

      if (citaExistente) {
        const indice = citas.findIndex(actual => actual.id === citaExistente.id);
        citas[indice] = cita;
      } else {
        citas.push(cita);
      }
      VetState.saveCitas(citas);
      limpiarFormulario();
      ocultarAlerta();
      renderizarAgenda();
      mostrarAlerta(citaExistente ? 'Cita actualizada correctamente.' : 'Cita agendada correctamente.', 'success');
    });

    tabla.addEventListener('click', event => {
      if (!(event.target instanceof Element)) return;
      const boton = event.target.closest('button[data-action]');
      if (!boton) return;

      const citas = VetState.getCitas();
      const cita = citas.find(actual => actual.id === boton.dataset.id);
      if (!cita) {
        mostrarAlerta('No se encontró la cita seleccionada. Actualice la agenda e inténtelo de nuevo.', 'error');
        renderizarAgenda();
        return;
      }

      if (boton.dataset.action === 'editar') {
        citaIdInput.value = cita.id;
        pacienteSelect.value = cita.pacienteId;
        veterinarioSelect.value = cita.veterinario;
        fechaInput.value = cita.fecha;
        horaInicioInput.value = cita.horaInicio;
        horaFinInput.value = cita.horaFin;
        motivoInput.value = cita.motivo;
        titulo.textContent = 'Editar Cita';
        guardarButton.textContent = 'Guardar Cambios';
        cancelarEdicionButton.style.display = 'inline-flex';
        ocultarAlerta();
        form.scrollIntoView({ behavior: 'smooth', block: 'start' });
        return;
      }

      if (boton.dataset.action === 'cancelar' && window.confirm('¿Desea cancelar esta cita?')) {
        cita.estado = 'Cancelada';
        VetState.saveCitas(citas);
        if (citaIdInput.value === cita.id) limpiarFormulario();
        renderizarAgenda();
        mostrarAlerta('Cita cancelada correctamente.', 'success');
      }
    });

    cancelarEdicionButton.addEventListener('click', () => {
      limpiarFormulario();
      ocultarAlerta();
    });

    if (limpiarFiltrosBtn) {
      limpiarFiltrosBtn.addEventListener('click', () => {
        busquedaInput.value = '';
        filtroFechaInput.value = '';
        if (filtroVetSelect) filtroVetSelect.value = '';
        if (filtroEstadoSelect) filtroEstadoSelect.value = '';
        renderizarAgenda();
      });
    }

    if (restaurarDatosBtn) {
      restaurarDatosBtn.addEventListener('click', () => {
        if (window.confirm('¿Restaurar los datos de ejemplo iniciales? Se borrarán los cambios locales actuales.')) {
          VetState.restaurarDatosEjemplo();
          cargarSelectorPacientes();
          limpiarFormulario();
          renderizarAgenda();
          mostrarAlerta('Datos de ejemplo restaurados en localStorage.', 'success');
        }
      });
    }

    busquedaInput.addEventListener('input', renderizarAgenda);
    filtroFechaInput.addEventListener('change', renderizarAgenda);
    if (filtroVetSelect) filtroVetSelect.addEventListener('change', renderizarAgenda);
    if (filtroEstadoSelect) filtroEstadoSelect.addEventListener('change', renderizarAgenda);

    renderizarAgenda();
  }
})();