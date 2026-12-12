# Sistema de Gestión de Turnos y Citas - Clínica Veterinaria

Proyecto final incremental de **Desarrollo de Software II** (Universidad del Valle).

## Necesidad que atiende
En las clínicas veterinarias pequeñas, la gestión informal de citas genera
cruces de horarios entre veterinarios y sobrecarga de pacientes en un mismo
bloque. Este sistema permite al recepcionista registrar pacientes y agendar
citas validando automáticamente la disponibilidad médica.

## Usuario
Recepcionista o auxiliar administrativo de la clínica.

## Recorrido principal
1. Consultar pacientes y la agenda/disponibilidad de los veterinarios.
2. Registrar una cita asociando paciente, veterinario, fecha y horario.
3. El sistema valida las reglas de negocio.
4. Si todo es correcto, guarda la cita; si no, muestra un mensaje que explica qué corregir.

## Reglas de negocio
1. Un veterinario no puede tener dos citas que se crucen en el tiempo.
2. Un veterinario no puede superar su cupo máximo de citas por día (8).

## Integrantes
- Juan Esteban Aguirre Castañeda
- Santiago Torres Rojas
- Nicolle Camila Hoyos Puin

## Tecnologías
HTML5, CSS3 y JavaScript (sin framework ni paso de compilación). Los datos se
guardan en `localStorage` del navegador. Ver justificación en
[docs/decisiones.md](docs/decisiones.md).

## Requisitos
Un navegador moderno (Chrome, Edge o Firefox) y Git. No requiere instalar dependencias, variables de entorno ni credenciales.

## Cómo configurar y ejecutar
```bash
git clone https://github.com/<organización-o-usuario>/proyecto-final-desarrollo2-veterinaria.git
cd proyecto-final-desarrollo2-veterinaria
```

Abrir el archivo `index.html` en el navegador (doble clic o arrastrarlo a una ventana del navegador).

Si algún navegador bloquea `localStorage` al abrir el archivo directamente, se puede servir la carpeta con un servidor local y abrir <http://localhost:8080>:
```bash
python -m http.server 8080
```

### Datos de ejemplo y persistencia
Al primer arranque se cargan pacientes y citas de ejemplo (`js/state.js`).
Los cambios quedan en `localStorage` y siguen disponibles al cerrar y reabrir
el navegador. Para volver a los datos de ejemplo: DevTools → Application →
Local Storage → borrar las claves `vetcare_*`.

## Cómo probar
Con Node.js 18 o superior instalado, ejecuta la suite de pruebas automatizadas (26 unitarias + 1 de integración) desde la raíz del proyecto:

```bash
npm test
```
tests/reglas.test.js: Valida datos obligatorios, fechas (incluidos años bisiestos), exclusividad de horarios (inicio, fin) y el límite de 8 citas confirmadas por veterinario y fecha.

tests/integracion.test.js: Comprueba el flujo completo entre el almacenamiento (VetState) y las reglas de negocio (ReglasCitas), incluyendo registro de paciente, saturación de cupo y liberación tras cancelar.

## Docker
Para construir y ejecutar la aplicación dentro de un contenedor Nginx en el puerto 8080:

```bash
docker build -t vetcare-clinica:1.0 .
docker run -d -p 8080:80 --name vetcare-app vetcare-clinica:1.0
```
Luego se abre http://localhost:8080 en el navegador. El contenedor incluye un HEALTHCHECK configurado sobre index.html.


## Estructura del repositorio
```
index.html        Agenda de citas
pacientes.html    Directorio de pacientes y dueños
nosotros.html     Equipo
contacto.html     Contacto
css/styles.css    Estilos (tema claro/oscuro)
js/state.js       Estado y persistencia (localStorage)
js/reglas.js      Reglas de negocio (funciones puras)
js/ui.js, app.js  Interfaz y eventos
js/theme.js       Tema y menú desplegable
docs/decisiones.md  Decisiones y riesgos
```

## Flujo de trabajo con Git
- `main` está protegida de trabajo directo: todo cambio entra por Pull Request.
- Ramas por tarea: `feature/<tema-corto>` (ej. `feature/regla-cruce-horario`), `fix/<tema>` o `docs/<tema>`.
- Commits pequeños con mensaje claro en imperativo (ej. `Agrega validación de cruce de horarios`).
- Cada PR usa la plantilla de `.github/pull_request_template.md` y requiere la revisión de al menos otro integrante, con una observación técnica que se responde en el mismo PR.

## Documentación
- [Decisiones y riesgos](docs/decisiones.md)