/**
 * Módulo de Observabilidad y Estado del Sistema (VetCare)
 * Registra eventos operativos sin exponer datos sensibles (nombres, teléfonos ni motivos)
 * y actualiza el indicador de disponibilidad en el footer.
 */
const VetObservabilidad = {
  logs: [],

  registrar(nivel, evento, detalle = '') {
    const registro = {
      timestamp: new Date().toISOString(),
      nivel, // 'INFO' | 'WARN' | 'ERROR'
      evento,
      detalle
    };
    this.logs.push(registro);
    if (this.logs.length > 50) this.logs.shift();

    const mensaje = `[VetCare][${registro.timestamp}][${nivel}] ${evento}${detalle ? ' - ' + detalle : ''}`;
    if (nivel === 'ERROR') console.error(mensaje);
    else if (nivel === 'WARN') console.warn(mensaje);
    else console.info(mensaje);
  },

  actualizarIndicadorFooter() {
    const contenedor = document.getElementById('system-health');
    if (!contenedor) return;

    const storageOk = typeof VetState !== 'undefined' && VetState.verificarSaludAlmacenamiento();
    const dot = contenedor.querySelector('.status-dot');
    const textos = contenedor.querySelectorAll('span');
    const label = textos[textos.length - 1];

    if (storageOk) {
      const citasActivas = VetState.getCitas().filter(c => c.estado === 'Confirmada').length;
      if (dot) dot.style.backgroundColor = '#16a34a';
      if (label) label.textContent = `Sistema Operativo | Storage OK | Citas activas: ${citasActivas}`;
      this.registrar('INFO', 'HEALTH_CHECK_OK', `Almacenamiento disponible. Citas activas: ${citasActivas}`);
    } else {
      if (dot) dot.style.backgroundColor = '#dc2626';
      if (label) label.textContent = 'Estado: Degradado (localStorage no disponible)';
      this.registrar('ERROR', 'STORAGE_UNAVAILABLE', 'El navegador bloqueó el acceso a localStorage');
    }
  }
};

document.addEventListener('DOMContentLoaded', () => {
  VetObservabilidad.actualizarIndicadorFooter();
});