# Registro de Decisiones de Arquitectura y Riesgos (ADR)

## 1. Arquitectura Modular Frontend + Persistencia Local (`localStorage`)
* **Problema:** Se requiere construir una aplicación web manejable para gestionar pacientes y citas veterinarias con persistencia de datos al reiniciar el sistema, sin agregar complejidad innecesaria de infraestructura de bases de datos externas.
* **Decisión:** Implementar una arquitectura modular en HTML5, CSS3 y JavaScript Vanilla separando responsabilidades en tres capas (`state.js` para almacenamiento, `reglas.js` para lógica de negocio pura y `ui.js`/`app.js` para interfaz), persistiendo en `localStorage`.
* **Beneficio:** Despliegue liviano (contenedor Nginx estático), ejecución instantánea sin dependencias pesadas y facilidad para probar las reglas de negocio de forma aislada en Node.js.
* **Costo / Limitación:** Los datos residen localmente en el navegador del equipo de recepción; no se sincronizan automáticamente entre múltiples computadores simultáneos sin un servidor central.

## 2. Desacoplamiento de Reglas de Negocio (`reglas.js`)
* **Problema:** Mezclar la validación de horarios y cupos diarios directamente dentro de los eventos del DOM dificulta la ejecución de pruebas automatizadas en el pipeline de Integración Continua.
* **Decisión:** Extraer las reglas de exclusividad horaria y límite diario (8 citas/día) como funciones puras exportables tanto para el navegador como para Node.js.
* **Beneficio:** Permite ejecutar pruebas unitarias rápidas en GitHub Actions sin necesidad de levantar un navegador headless.
* **Costo / Limitación:** Requiere mantener compatibilidad de exportación (`module.exports`) al final de los archivos JS.

## 3. Identificación y Priorización de Riesgos
1. **Riesgo 1 (Prioritario — Calidad de Datos):** Agendar citas solapadas para un mismo veterinario o superar el límite diario de 8 atenciones debido a errores humanos en recepción.
   * *Mitigación:* Validación estricta antes de persistir en `localStorage`, mostrando mensajes de rechazo explícitos y cubriendo los casos límite con pruebas automatizadas.
2. **Riesgo 2 (Entrega):** Subir cambios que rompan la lógica de validación por falta de revisión entre integrantes.
   * *Mitigación:* Flujo obligatorio de ramas (`feature/*`), revisión cruzada por Pull Request y validación automática en GitHub Actions.