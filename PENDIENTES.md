# Pendientes de Gestión de Eventos

La versión conectada a Supabase permite gestionar eventos, consultar el catálogo por perfil y administrar usuarios, categorías y bitácora. Los siguientes flujos del ISR están pendientes en esa versión.

| Flujo | Trabajo pendiente | Cómo verificarlo |
| --- | --- | --- |
| Inscripción y cupo | Mostrar lugares disponibles y eventos llenos. Permitir al estudiante inscribirse y cancelar. Validar en la base el plazo, el estado del evento, el cupo y las inscripciones duplicadas. | Con dos estudiantes y un solo lugar, solo uno consigue inscribirse. Al cancelar, el lugar vuelve a estar disponible. Una actividad cancelada rechaza nuevas inscripciones. |
| Mis inscripciones y ficha digital | Mostrar las actividades del estudiante, el estado de su inscripción y el comprobante con folio único. | El estudiante puede recuperar su ficha tras cerrar sesión y solo puede consultar sus propias inscripciones. |
| Participantes y asistencia | Permitir al responsable consultar el listado de sus eventos, descargarlo o imprimirlo para firma, registrar asistencia y consultar el histórico. | El responsable registra y corrige una asistencia. El historial conserva el registro y otro organizador no puede modificarlo. |
| Integración institucional | Acordar con el SIM el mecanismo de autenticación y el origen del padrón y de los espacios. La demo utiliza Supabase Auth y una sala de prueba. | Una identidad institucional autorizada recibe su perfil y el formulario ofrece espacios con claves y aforos oficiales. |

## Antes de publicar

- Decidir cómo compartir las cuentas de demostración. El README contiene credenciales activas y el perfil administrador puede modificar accesos. Si se decide retirarlas antes del primer push, rotarlas en Supabase y excluirlas también de los commits que se vayan a publicar.
- Al completar los flujos anteriores, probarlos desde la interfaz con los tres perfiles y verificar las restricciones de acceso en la base de datos.
