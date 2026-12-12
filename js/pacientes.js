(function () {
  document.addEventListener('DOMContentLoaded', iniciarPacientes);

  function iniciarPacientes() {
    const form = document.getElementById('form-paciente');
    if (!form) return;

    const idInput = document.getElementById('paciente-id');
    const nombreInput = document.getElementById('paciente-nombre');
    const especieSelect = document.getElementById('paciente-especie');
    const razaInput = document.getElementById('paciente-raza');
    const duenoInput = document.getElementById('paciente-dueno');
    const telefonoInput = document.getElementById('paciente-telefono');
    const alerta = document.getElementById('alerta-paciente');
    const titulo = document.getElementById('form-paciente-titulo');
    const guardarBtn = document.getElementById('btn-guardar-paciente');
    const cancelarBtn = document.getElementById('btn-cancelar-paciente');
    const tabla = document.getElementById('tabla-pacientes-body');
    const busquedaInput = document.getElementById('busqueda-paciente');
    const filtroEspecieSelect = document.getElementById('filtro-especie');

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
      idInput.value = '';
      titulo.textContent = 'Registrar Paciente';
      guardarBtn.textContent = 'Guardar Paciente';
      cancelarBtn.style.display = 'none';
    }

    function validarPaciente(datos) {
      const errores = [];
      if (!datos.nombre || datos.nombre.trim().length < 2) {
        errores.push('El nombre de la mascota debe tener al menos 2 caracteres.');
      }
      if (!datos.dueno || datos.dueno.trim().length < 3) {
        errores.push('Indique el nombre completo del dueño o responsable.');
      }
      const telLimpio = (datos.telefono || '').replace(/\s+/g, '');
      if (!/^\d{7,15}$/.test(telLimpio)) {
        errores.push('El teléfono debe contener entre 7 y 15 dígitos numéricos.');
      }
      return errores;
    }

    function generarIdPaciente(pacientes) {
      let consecutivo = pacientes.length + 1;
      let id = `PAC-${String(consecutivo).padStart(3, '0')}`;
      while (pacientes.some(p => p.id === id)) {
        consecutivo += 1;
        id = `PAC-${String(consecutivo).padStart(3, '0')}`;
      }
      return id;
    }

    function crearBoton(texto, accion, id, clases) {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = clases;
      btn.textContent = texto;
      btn.dataset.action = accion;
      btn.dataset.id = id;
      return btn;
    }

    function renderizarPacientes() {
      const pacientes = VetState.getPacientes();
      const consulta = busquedaInput.value.trim().toLocaleLowerCase();
      const especieFiltro = filtroEspecieSelect ? filtroEspecieSelect.value : '';

      const filtrados = pacientes.filter(p => {
        if (especieFiltro && p.especie !== especieFiltro) return false;
        const texto = `${p.id} ${p.nombre} ${p.especie} ${p.raza} ${p.dueno} ${p.telefono}`.toLocaleLowerCase();
        return !consulta || texto.includes(consulta);
      });

      tabla.replaceChildren();

      if (filtrados.length === 0) {
        const fila = document.createElement('tr');
        const celda = document.createElement('td');
        celda.colSpan = 5;
        celda.textContent = 'No se encontraron pacientes con los filtros actuales.';
        fila.appendChild(celda);
        tabla.appendChild(fila);
        return;
      }

      filtrados.forEach(paciente => {
        const fila = document.createElement('tr');

        const celdaMascota = document.createElement('td');
        celdaMascota.innerHTML = `<strong>${paciente.nombre}</strong> <small style="color: var(--text-muted);">(${paciente.id})</small>`;
        fila.appendChild(celdaMascota);

        const celdaEspecie = document.createElement('td');
        celdaEspecie.textContent = paciente.raza ? `${paciente.especie} — ${paciente.raza}` : paciente.especie;
        fila.appendChild(celdaEspecie);

        const celdaDueno = document.createElement('td');
        celdaDueno.textContent = paciente.dueno;
        fila.appendChild(celdaDueno);

        const celdaTel = document.createElement('td');
        celdaTel.textContent = paciente.telefono;
        fila.appendChild(celdaTel);

        const celdaAcciones = document.createElement('td');
        celdaAcciones.style.display = 'flex';
        celdaAcciones.style.gap = '0.4rem';
        celdaAcciones.appendChild(crearBoton('Editar', 'editar', paciente.id, 'btn btn-outline btn-sm'));
        celdaAcciones.appendChild(crearBoton('Eliminar', 'eliminar', paciente.id, 'btn btn-secondary btn-sm'));
        fila.appendChild(celdaAcciones);

        tabla.appendChild(fila);
      });
    }

    form.addEventListener('submit', event => {
      event.preventDefault();
      const pacientes = VetState.getPacientes();
      const id = idInput.value;
      const existente = pacientes.find(p => p.id === id);

      const datos = {
        id: existente ? existente.id : generarIdPaciente(pacientes),
        nombre: nombreInput.value.trim(),
        especie: especieSelect.value,
        raza: razaInput.value.trim() || 'Criollo / Mestizo',
        dueno: duenoInput.value.trim(),
        telefono: telefonoInput.value.replace(/\s+/g, '')
      };

      const errores = validarPaciente(datos);
      if (errores.length > 0) {
        mostrarAlerta(errores.join(' '), 'error');
        return;
      }

      // Evitar duplicados exactos (misma mascota + mismo dueño) al crear
      if (!existente) {
        const duplicado = pacientes.some(
          p => p.nombre.toLocaleLowerCase() === datos.nombre.toLocaleLowerCase() &&
               p.dueno.toLocaleLowerCase() === datos.dueno.toLocaleLowerCase()
        );
        if (duplicado) {
          mostrarAlerta(`Ya existe un paciente llamado "${datos.nombre}" registrado a nombre de ${datos.dueno}.`, 'error');
          return;
        }
        pacientes.push(datos);
      } else {
        const idx = pacientes.findIndex(p => p.id === existente.id);
        pacientes[idx] = datos;
      }

      VetState.savePacientes(pacientes);
      limpiarFormulario();
      ocultarAlerta();
      renderizarPacientes();
      mostrarAlerta(
        existente ? 'Datos del paciente actualizados correctamente.' : `Paciente ${datos.nombre} (${datos.id}) registrado y guardado.`,
        'success'
      );
    });

    tabla.addEventListener('click', event => {
      if (!(event.target instanceof Element)) return;
      const boton = event.target.closest('button[data-action]');
      if (!boton) return;

      const pacientes = VetState.getPacientes();
      const paciente = pacientes.find(p => p.id === boton.dataset.id);
      if (!paciente) return;

      if (boton.dataset.action === 'editar') {
        idInput.value = paciente.id;
        nombreInput.value = paciente.nombre;
        especieSelect.value = paciente.especie;
        razaInput.value = paciente.raza;
        duenoInput.value = paciente.dueno;
        telefonoInput.value = paciente.telefono;
        titulo.textContent = `Editar Paciente (${paciente.id})`;
        guardarBtn.textContent = 'Actualizar Paciente';
        cancelarBtn.style.display = 'inline-flex';
        ocultarAlerta();
        form.scrollIntoView({ behavior: 'smooth', block: 'start' });
        return;
      }

      if (boton.dataset.action === 'eliminar') {
        if (VetState.pacienteTieneCitasActivas(paciente.id)) {
          mostrarAlerta(
            `No se puede eliminar a ${paciente.nombre} porque tiene citas confirmadas en la agenda. Cancele sus citas primero.`,
            'error'
          );
          return;
        }
        if (window.confirm(`¿Eliminar al paciente ${paciente.nombre} (${paciente.dueno})?`)) {
          const restantes = pacientes.filter(p => p.id !== paciente.id);
          VetState.savePacientes(restantes);
          if (idInput.value === paciente.id) limpiarFormulario();
          renderizarPacientes();
          mostrarAlerta('Paciente eliminado del directorio.', 'success');
        }
      }
    });

    cancelarBtn.addEventListener('click', () => {
      limpiarFormulario();
      ocultarAlerta();
    });

    busquedaInput.addEventListener('input', renderizarPacientes);
    if (filtroEspecieSelect) {
      filtroEspecieSelect.addEventListener('change', renderizarPacientes);
    }

    renderizarPacientes();
  }
})();