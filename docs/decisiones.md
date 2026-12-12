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

## 3. Flujo de trabajo con Git: ramas por tarea y Pull Requests
* **Problema:** Con tres integrantes editando los mismos archivos HTML/JS, es fácil pisar cambios o integrar código sin revisar.
* **Decisión:** No trabajar directo en `main`. Cada tarea va en una rama (`feature/*`, `fix/*`, `docs/*`) y entra por Pull Request con la plantilla del repositorio y la revisión de otro integrante.
* **Beneficio:** Historial comprensible, revisión cruzada y evidencia de la participación de cada integrante.
* **Costo / Limitación:** Agrega fricción en cambios pequeños. Se acepta porque la revisión es un criterio del proyecto.

## 4. Ejecución local sin compilación
* **Problema:** Cualquier integrante debe poder ejecutar el producto sin instalar herramientas pesadas.
* **Decisión:** El producto es estático: se ejecuta abriendo `index.html` en el navegador (con un servidor local opcional, ver README). No hay `build` ni credenciales.
* **Beneficio:** Reproducible en minutos por cualquier compañero.
* **Costo / Limitación:** Sin empaquetado todavía; el contenedor (Nginx) se prepara en la Fase 5.

## 5. Decisiones de dominio implementadas (pendientes de confirmación)
Las siguientes reglas ya están implementadas en `js/reglas.js` y cubiertas por pruebas. Confirmar con el equipo que reflejan lo acordado:
* **Citas contiguas:** se permite que una cita empiece a la hora exacta en que termina otra (10:00–11:00 y 11:00–12:00 no se cruzan). Se trata cada cita como intervalo `[inicio, fin)`.
* **Qué cuenta para el cupo diario:** solo citas en estado `Confirmada`; una cita cancelada libera cupo. El máximo es de 8 citas por veterinario y fecha.
* **Perfil de administrador:** duda enviada a la docente. Mientras no se indique lo contrario, queda fuera del alcance.

## 6. Identificación y Priorización de Riesgos
| # | Riesgo | Tipo | Prioridad | Mitigación |
|---|--------|------|-----------|------------|
| 1 | Agendar citas solapadas o superar el límite diario de 8 atenciones por errores humanos en recepción. | Calidad de datos | **Alta (prioritario)** | Validación estricta antes de persistir en `localStorage`, mensajes de rechazo explícitos y pruebas automatizadas de casos límite. |
| 2 | Subir cambios que rompan la lógica de validación por falta de revisión. | Entrega | Alta | Flujo de ramas `feature/*`, revisión cruzada por Pull Request y validación automática en GitHub Actions (Fase 4). |
| 3 | Pérdida de datos al borrar los datos del navegador o por almacenamiento no disponible. | Calidad / operación | Media | Verificación de disponibilidad del almacenamiento (`verificarSaludAlmacenamiento`), limitación documentada y datos de ejemplo reproducibles. |
| 4 | Reglas ambiguas (citas contiguas, citas canceladas) que generan pruebas contradictorias. | Diseño | Media | Confirmar con el equipo las reglas implementadas y mantenerlas documentadas en la sección 5. |

## 7. Integridad Referencial Paciente–Cita y Consulta Filtrada
* **Problema:** El directorio de pacientes (`pacientes.html`) estaba sin lógica CRUD conectada a la interfaz, no se validaba si un paciente tenía citas activas antes de eliminarlo ni existía una forma rápida de reiniciar `localStorage` durante pruebas o demostraciones.
* **Decisión:** Implementar `js/pacientes.js` conectado a `VetState` (`localStorage`), validar la existencia del paciente antes de agendar una cita, impedir la eliminación de pacientes con citas en estado `Confirmada`, incorporar filtros combinados en la agenda (veterinario, estado y fecha) y añadir un botón de restauración controlada de datos iniciales.
* **Beneficio:** Garantiza consistencia entre las dos entidades principales del sistema (pacientes y citas), agiliza la búsqueda diaria en recepción y permite restablecer un estado limpio en un clic para pruebas y sustentación.
* **Costo / Limitación:** La restauración borra los registros creados manualmente en el navegador actual; por seguridad exige confirmación explícita del usuario.

## 8. Automatización CI/CD, Contenedorización y Observabilidad
* **Problema:** Se requiere garantizar de forma automática que ningún cambio rompa las reglas de negocio, generar un artefacto reproducible para entrega y diagnosticar fallos operativos sin exponer información sensible.
* **Decisión:** Configurar un pipeline en GitHub Actions (`.github/workflows/ci.yml`) que ejecuta las 27 pruebas (`npm test`), valida la estructura, construye la imagen `Dockerfile` (`nginx:alpine` con `HEALTHCHECK`) y publica el artefacto `vetcare-web-<sha>`. En cliente, `js/observabilidad.js` monitorea la salud de `localStorage` en el footer y registra eventos técnicos sin datos personales.
* **Beneficio:** Trazabilidad completa desde cada commit hasta el artefacto empaquetado y detección inmediata de fallos de almacenamiento o regresión de pruebas.
* **Costo / Limitación:** El almacenamiento de artefactos en GitHub Actions tiene retención temporal (7 días) y los logs del navegador son locales a la sesión abierta.