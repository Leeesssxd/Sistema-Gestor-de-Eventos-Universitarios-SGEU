# Pendientes de Gestión de Eventos

La versión conectada a Supabase permite gestionar eventos, consultar el catálogo por perfil y administrar usuarios, categorías y bitácora. Con la migración de inscripciones aplicada, el portal estilo SIM también permite al estudiante consultar cupos, inscribirse, cancelar y recuperar su ficha con folio desde **Mis eventos**.

Los siguientes flujos del ISR siguen pendientes.

| Flujo | Trabajo pendiente | Cómo verificarlo |
| --- | --- | --- |
| Participantes y asistencia | Permitir al responsable consultar el listado de sus eventos, descargarlo o imprimirlo para firma, registrar asistencia y consultar el histórico. | El responsable registra y corrige una asistencia. El historial conserva el registro y otro organizador no puede modificarlo. |
| Integración institucional | Acordar con el SIM el mecanismo de autenticación y el origen del padrón y de los espacios. La demo utiliza Supabase Auth y una sala de prueba. | Una identidad institucional autorizada recibe su perfil y el formulario ofrece espacios con claves y aforos oficiales. |

## Antes de publicar

- Rotar en Supabase las contraseñas de demostración que se expusieron en GitHub y entregar los accesos por un canal privado.
- Verificar los flujos habilitados y las restricciones de cada perfil según la [guía de despliegue](DESPLIEGUE.md).
