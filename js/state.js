/**
 * Capa de Estado y Persistencia Local (localStorage)
 * Entidades: Pacientes y Citas
 */

const STORAGE_KEYS = {
  PACIENTES: 'vetcare_pacientes_v1',
  CITAS: 'vetcare_citas_v1'
};

function obtenerFechaHoy() {
  return new Date().toISOString().split('T')[0];
}

const DATOS_INICIALES = {
  pacientes: [
    { id: 'PAC-001', nombre: 'Max', especie: 'Canino', raza: 'Golden Retriever', dueno: 'Carlos Mendoza', telefono: '3104567890' },
    { id: 'PAC-002', nombre: 'Luna', especie: 'Felino', raza: 'Siamés', dueno: 'María Fernanda Ruiz', telefono: '3159876543' },
    { id: 'PAC-003', nombre: 'Rocky', especie: 'Canino', raza: 'Bulldog Francés', dueno: 'Andrés Morales', telefono: '3001122334' }
  ],
  citas: [
    {
      id: 'CIT-001',
      pacienteId: 'PAC-001',
      veterinario: 'Dr. Juan Pérez',
      fecha: obtenerFechaHoy(),
      horaInicio: '10:00',
      horaFin: '11:00',
      motivo: 'Control general y desparasitación',
      estado: 'Confirmada'
    },
    {
      id: 'CIT-002',
      pacienteId: 'PAC-002',
      veterinario: 'Dra. Laura Gómez',
      fecha: obtenerFechaHoy(),
      horaInicio: '09:00',
      horaFin: '09:45',
      motivo: 'Revisión post-operatoria',
      estado: 'Confirmada'
    }
  ]
};

const VetState = {
  init() {
    if (typeof localStorage === 'undefined') return;

    if (!localStorage.getItem(STORAGE_KEYS.PACIENTES)) {
      localStorage.setItem(STORAGE_KEYS.PACIENTES, JSON.stringify(DATOS_INICIALES.pacientes));
    }
    if (!localStorage.getItem(STORAGE_KEYS.CITAS)) {
      localStorage.setItem(STORAGE_KEYS.CITAS, JSON.stringify(DATOS_INICIALES.citas));
    }
  },

  getPacientes() {
    if (typeof localStorage === 'undefined') return [...DATOS_INICIALES.pacientes];
    return JSON.parse(localStorage.getItem(STORAGE_KEYS.PACIENTES)) || [];
  },

  savePacientes(pacientes) {
    if (typeof localStorage !== 'undefined') {
      localStorage.setItem(STORAGE_KEYS.PACIENTES, JSON.stringify(pacientes));
    }
  },

  getCitas() {
    if (typeof localStorage === 'undefined') return [...DATOS_INICIALES.citas];
    return JSON.parse(localStorage.getItem(STORAGE_KEYS.CITAS)) || [];
  },

  saveCitas(citas) {
    if (typeof localStorage !== 'undefined') {
      localStorage.setItem(STORAGE_KEYS.CITAS, JSON.stringify(citas));
    }
  },

  verificarSaludAlmacenamiento() {
    try {
      const testKey = '__vetcare_health_check__';
      localStorage.setItem(testKey, 'ok');
      localStorage.removeItem(testKey);
      return true;
    } catch (e) {
      return false;
    }
  }
};

if (typeof window !== 'undefined') {
  VetState.init();
}

if (typeof module !== 'undefined' && module.exports) {
  module.exports = { VetState, DATOS_INICIALES, obtenerFechaHoy };
}