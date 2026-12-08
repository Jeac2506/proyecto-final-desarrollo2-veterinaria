/**
 * Reglas de negocio de citas (funciones puras, sin DOM ni localStorage).
 *
 * Una cita tiene la forma:
 * { id, pacienteId, veterinario, fecha: 'YYYY-MM-DD', horaInicio: 'HH:MM',
 *   horaFin: 'HH:MM', motivo, estado: 'Confirmada' | 'Cancelada' }
 *
 * Decisiones de dominio (ver docs/decisiones.md, sección 5):
 * - Cada cita es un intervalo [inicio, fin): una cita que empieza justo cuando
 *   termina otra NO se cruza.
 * - Solo las citas 'Confirmada' bloquean horario y cuentan para el cupo diario.
 */

const CUPO_MAXIMO_DIARIO = 8;
const ESTADO_CONFIRMADA = 'Confirmada';

/** Convierte 'HH:MM' a minutos desde las 00:00. Devuelve NaN si el formato es inválido. */
function aMinutos(hora) {
  if (typeof hora !== 'string' || !/^([01]\d|2[0-3]):[0-5]\d$/.test(hora)) return NaN;
  const [h, m] = hora.split(':').map(Number);
  return h * 60 + m;
}

/** Citas que realmente cuentan: confirmadas y distintas de la que se está creando/editando. */
function citasActivas(cita, citas) {
  return citas.filter(c => c.estado === ESTADO_CONFIRMADA && c.id !== cita.id);
}

function fechaValida(fecha) {
  if (typeof fecha !== 'string' || fecha.length !== 10) return false;
  const coincidencia = /^(\d{4})-(\d{2})-(\d{2})$/.exec(fecha);
  if (!coincidencia) return false;

  const anio = Number(coincidencia[1]);
  const mes = Number(coincidencia[2]);
  const dia = Number(coincidencia[3]);
  if (anio < 1 || mes < 1 || mes > 12) return false;

  const bisiesto = anio % 4 === 0 && (anio % 100 !== 0 || anio % 400 === 0);
  const diasPorMes = [31, bisiesto ? 29 : 28, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31];
  return dia >= 1 && dia <= diasPorMes[mes - 1];
}

/** Regla 0: datos obligatorios y horario coherente. Devuelve lista de mensajes (vacía si todo está bien). */
function validarDatos(cita) {
  const errores = [];
  if (!cita.pacienteId) errores.push('Seleccione un paciente.');
  if (!cita.veterinario) errores.push('Seleccione un médico veterinario.');
  if (!cita.fecha) errores.push('Indique la fecha de la cita.');
  else if (!fechaValida(cita.fecha)) errores.push('La fecha de la cita no es válida (use el formato AAAA-MM-DD).');
  if (typeof cita.motivo !== 'string' || !cita.motivo.trim()) errores.push('Indique el motivo de la consulta.');

  const inicio = aMinutos(cita.horaInicio);
  const fin = aMinutos(cita.horaFin);
  if (Number.isNaN(inicio)) errores.push('La hora de inicio no es válida (use el formato HH:MM).');
  if (Number.isNaN(fin)) errores.push('La hora de fin no es válida (use el formato HH:MM).');
  if (!Number.isNaN(inicio) && !Number.isNaN(fin) && fin <= inicio) {
    errores.push('La hora de fin debe ser posterior a la hora de inicio.');
  }
  return errores;
}

/** Regla 1: devuelve la cita existente con la que se cruza, o null si no hay cruce. */
function buscarCruce(cita, citas) {
  const inicio = aMinutos(cita.horaInicio);
  const fin = aMinutos(cita.horaFin);
  return citasActivas(cita, citas).find(c =>
    c.veterinario === cita.veterinario &&
    c.fecha === cita.fecha &&
    inicio < aMinutos(c.horaFin) &&
    aMinutos(c.horaInicio) < fin
  ) || null;
}

/** Regla 2: true si agregar la cita superaría el cupo diario del veterinario. */
function superaCupoDiario(cita, citas, cupo = CUPO_MAXIMO_DIARIO) {
  const delDia = citasActivas(cita, citas).filter(c =>
    c.veterinario === cita.veterinario && c.fecha === cita.fecha
  );
  return delDia.length >= cupo;
}

/**
 * Valida una cita nueva o editada contra las citas existentes.
 * Devuelve { valido: boolean, errores: string[] } con mensajes para el recepcionista.
 */
function validarCita(cita, citas, cupo = CUPO_MAXIMO_DIARIO) {
  const errores = validarDatos(cita);
  if (errores.length > 0) return { valido: false, errores };

  const cruce = buscarCruce(cita, citas);
  if (cruce) {
    errores.push(
      `${cita.veterinario} ya tiene una cita de ${cruce.horaInicio} a ${cruce.horaFin} ` +
      `ese día. Elija otro horario u otro veterinario.`
    );
  }
  if (superaCupoDiario(cita, citas, cupo)) {
    errores.push(
      `${cita.veterinario} ya alcanzó el máximo de ${cupo} citas para esa fecha. Elija otra fecha u otro veterinario.`
    );
  }
  return { valido: errores.length === 0, errores };
}

const ReglasCitas = {
  CUPO_MAXIMO_DIARIO, aMinutos, fechaValida, validarDatos, buscarCruce, superaCupoDiario, validarCita
};

if (typeof module !== 'undefined' && module.exports) {
  module.exports = ReglasCitas;
}