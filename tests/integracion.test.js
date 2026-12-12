const test = require('node:test');
const assert = require('node:assert/strict');

// Simulación de localStorage en memoria para validar la capa de estado en Node.js
const store = {};
global.localStorage = {
  getItem: key => (key in store ? store[key] : null),
  setItem: (key, val) => { store[key] = String(val); },
  removeItem: key => { delete store[key]; }
};

const { VetState, obtenerFechaHoy } = require('../js/state.js');
const ReglasCitas = require('../js/reglas.js');

test('integración VetState + ReglasCitas: ciclo completo de paciente, cupo diario y cancelación', () => {
  // 1. Inicializar estado y verificar salud del almacenamiento
  VetState.restaurarDatosEjemplo();
  assert.equal(VetState.verificarSaludAlmacenamiento(), true);

  // 2. Registrar nuevo paciente y verificar persistencia e integridad
  const pacientes = VetState.getPacientes();
  pacientes.push({
    id: 'PAC-099',
    nombre: 'Toby',
    especie: 'Canino',
    raza: 'Beagle',
    dueno: 'Santiago Torres',
    telefono: '3101234567'
  });
  VetState.savePacientes(pacientes);
  assert.equal(VetState.existePaciente('PAC-099'), true);
  assert.equal(VetState.pacienteTieneCitasActivas('PAC-099'), false);

  // 3. Agendar 8 citas confirmadas para un mismo veterinario en una fecha libre
  const fechaPrueba = '2026-12-22';
  const vet = 'Dr. Andrés Silva';
  let citas = VetState.getCitas();

  for (let i = 0; i < 8; i++) {
    const hIni = `${String(8 + i).padStart(2, '0')}:00`;
    const hFin = `${String(8 + i).padStart(2, '0')}:30`;
    const nueva = {
      id: `CIT-INT-${i}`,
      pacienteId: 'PAC-099',
      veterinario: vet,
      fecha: fechaPrueba,
      horaInicio: hIni,
      horaFin: hFin,
      motivo: 'Control integración',
      estado: 'Confirmada'
    };
    const res = ReglasCitas.validarCita(nueva, citas);
    assert.equal(res.valido, true);
    citas.push(nueva);
  }
  VetState.saveCitas(citas);
  assert.equal(VetState.pacienteTieneCitasActivas('PAC-099'), true);

  // 4. Intentar guardar una 9ª cita ese mismo día -> debe rechazarse por cupo
  const novena = {
    id: 'CIT-INT-9',
    pacienteId: 'PAC-099',
    veterinario: vet,
    fecha: fechaPrueba,
    horaInicio: '17:00',
    horaFin: '17:30',
    motivo: 'Novena cita',
    estado: 'Confirmada'
  };
  const resNovena = ReglasCitas.validarCita(novena, VetState.getCitas());
  assert.equal(resNovena.valido, false);

  // 5. Cancelar una cita confirmada y comprobar que libera cupo para la 9ª
  const citasActualizadas = VetState.getCitas();
  citasActualizadas.find(c => c.id === 'CIT-INT-0').estado = 'Cancelada';
  VetState.saveCitas(citasActualizadas);

  const resDespuesCancelar = ReglasCitas.validarCita(novena, VetState.getCitas());
  assert.equal(resDespuesCancelar.valido, true);
});