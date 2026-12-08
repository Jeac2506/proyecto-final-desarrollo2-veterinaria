const test = require('node:test');
const assert = require('node:assert/strict');
const R = require('../js/reglas.js');

const JUAN = 'Dr. Juan Pérez';
const LAURA = 'Dra. Laura Gómez';
const DIA = '2026-12-10';

function cita(extra = {}) {
  return {
    id: 'CIT-X', pacienteId: 'PAC-001', veterinario: JUAN, fecha: DIA,
    horaInicio: '10:00', horaFin: '11:00', motivo: 'Control', estado: 'Confirmada',
    ...extra
  };
}

/** n citas confirmadas de media hora para un veterinario, sin cruces entre sí. */
function agendaLlena(n, veterinario = JUAN, fecha = DIA) {
  return Array.from({ length: n }, (_, i) => {
    const inicio = 8 * 60 + i * 30;
    const hh = h => String(Math.floor(h / 60)).padStart(2, '0') + ':' + String(h % 60).padStart(2, '0');
    return cita({ id: `CIT-${i}`, veterinario, fecha, horaInicio: hh(inicio), horaFin: hh(inicio + 30) });
  });
}

// ---------- Validación de datos ----------
test('datos: cita completa y válida no produce errores', () => {
  assert.deepEqual(R.validarDatos(cita()), []);
});

test('datos: faltan campos obligatorios -> un mensaje por campo', () => {
  const errores = R.validarDatos(cita({ pacienteId: '', veterinario: '', fecha: '', motivo: '  ' }));
  assert.equal(errores.length, 4);
});

test('datos: hora fin igual a inicio se rechaza', () => {
  const errores = R.validarDatos(cita({ horaInicio: '10:00', horaFin: '10:00' }));
  assert.match(errores[0], /posterior/);
});

test('datos: hora fin anterior a inicio se rechaza', () => {
  assert.equal(R.validarDatos(cita({ horaInicio: '11:00', horaFin: '10:00' })).length, 1);
});

test('datos: hora con formato inválido se rechaza', () => {
  assert.equal(R.validarDatos(cita({ horaInicio: '25:00' })).length, 1);
  assert.equal(R.validarDatos(cita({ horaInicio: '', horaFin: '' })).length, 2);
});

test('datos: fecha inexistente o con formato inválido se rechaza', () => {
  for (const fecha of ['2026-02-30', '10/12/2026', '2026-13-01']) {
    const errores = R.validarDatos(cita({ fecha }));
    assert.equal(errores.length, 1);
    assert.match(errores[0], /fecha de la cita no es válida/);
  }
});

test('datos: acepta el 29 de febrero solo en años bisiestos', () => {
  assert.deepEqual(R.validarDatos(cita({ fecha: '2024-02-29' })), []);
  assert.equal(R.validarDatos(cita({ fecha: '2025-02-29' })).length, 1);
});

// ---------- Regla 1: cruce de horario ----------
const existente = [cita({ id: 'CIT-A', horaInicio: '10:00', horaFin: '11:00' })];

test('regla 1: rechaza cita que se cruza parcialmente (ejemplo del enunciado, 10:30)', () => {
  const r = R.validarCita(cita({ id: 'N', horaInicio: '10:30', horaFin: '11:30' }), existente);
  assert.equal(r.valido, false);
  assert.match(r.errores[0], /10:00 a 11:00/);
});

test('regla 1: rechaza cita que empieza antes y termina dentro de otra', () => {
  assert.equal(R.validarCita(cita({ id: 'N', horaInicio: '09:30', horaFin: '10:30' }), existente).valido, false);
});

test('regla 1: rechaza cita contenida dentro de otra', () => {
  assert.equal(R.validarCita(cita({ id: 'N', horaInicio: '10:15', horaFin: '10:45' }), existente).valido, false);
});

test('regla 1: rechaza cita que contiene a otra', () => {
  assert.equal(R.validarCita(cita({ id: 'N', horaInicio: '09:00', horaFin: '12:00' }), existente).valido, false);
});

test('regla 1: rechaza cita con exactamente el mismo horario', () => {
  assert.equal(R.validarCita(cita({ id: 'N' }), existente).valido, false);
});

test('regla 1 (límite): cita que empieza cuando termina otra es válida', () => {
  assert.equal(R.validarCita(cita({ id: 'N', horaInicio: '11:00', horaFin: '12:00' }), existente).valido, true);
});

test('regla 1 (límite): cita que termina cuando empieza otra es válida', () => {
  assert.equal(R.validarCita(cita({ id: 'N', horaInicio: '09:00', horaFin: '10:00' }), existente).valido, true);
});

test('regla 1: mismo horario con otro veterinario es válido', () => {
  assert.equal(R.validarCita(cita({ id: 'N', veterinario: LAURA }), existente).valido, true);
});

test('regla 1: mismo horario en otra fecha es válido', () => {
  assert.equal(R.validarCita(cita({ id: 'N', fecha: '2026-12-11' }), existente).valido, true);
});

test('regla 1: una cita cancelada no bloquea el horario', () => {
  const canceladas = [cita({ id: 'CIT-A', estado: 'Cancelada' })];
  assert.equal(R.validarCita(cita({ id: 'N' }), canceladas).valido, true);
});

test('regla 1: al editar, la cita no se cruza consigo misma', () => {
  const editada = cita({ id: 'CIT-A', horaInicio: '10:15', horaFin: '11:15' });
  assert.equal(R.validarCita(editada, existente).valido, true);
});

// ---------- Regla 2: cupo diario ----------
test('regla 2: con 7 citas ese día, la octava se acepta', () => {
  const nueva = cita({ id: 'N', horaInicio: '15:00', horaFin: '15:30' });
  assert.equal(R.validarCita(nueva, agendaLlena(7)).valido, true);
});

test('regla 2: con 8 citas ese día, la novena se rechaza con mensaje explicativo', () => {
  const nueva = cita({ id: 'N', horaInicio: '15:00', horaFin: '15:30' });
  const r = R.validarCita(nueva, agendaLlena(8));
  assert.equal(r.valido, false);
  assert.match(r.errores[0], /máximo de 8 citas/);
});

test('regla 2: una cita cancelada libera cupo', () => {
  const agenda = agendaLlena(8);
  agenda[0].estado = 'Cancelada';
  const nueva = cita({ id: 'N', horaInicio: '15:00', horaFin: '15:30' });
  assert.equal(R.validarCita(nueva, agenda).valido, true);
});

test('regla 2: las citas de otro día no cuentan', () => {
  const nueva = cita({ id: 'N', fecha: '2026-12-11', horaInicio: '15:00', horaFin: '15:30' });
  assert.equal(R.validarCita(nueva, agendaLlena(8)).valido, true);
});

test('regla 2: las citas de otro veterinario no cuentan', () => {
  const nueva = cita({ id: 'N', veterinario: LAURA, horaInicio: '15:00', horaFin: '15:30' });
  assert.equal(R.validarCita(nueva, agendaLlena(8)).valido, true);
});

test('regla 2: editar una de las 8 citas del día no cuenta como una novena', () => {
  const agenda = agendaLlena(8);
  const editada = { ...agenda[3], motivo: 'Cambio de motivo' };
  assert.equal(R.validarCita(editada, agenda).valido, true);
});

// ---------- Ambas reglas ----------
test('ambas reglas: se informan los dos motivos de rechazo a la vez', () => {
  const agenda = agendaLlena(8); // ocupa 08:00-12:00
  const nueva = cita({ id: 'N', horaInicio: '09:00', horaFin: '09:30' });
  const r = R.validarCita(nueva, agenda);
  assert.equal(r.valido, false);
  assert.equal(r.errores.length, 2);
});

test('datos inválidos: no se evalúan las reglas y se devuelven solo los errores de datos', () => {
  const r = R.validarCita(cita({ id: 'N', horaInicio: '12:00', horaFin: '11:00' }), existente);
  assert.equal(r.valido, false);
  assert.equal(r.errores.length, 1);
});