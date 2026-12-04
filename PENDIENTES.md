# Pendientes de Gestión de Eventos

La versión conectada a Supabase permite gestionar eventos, consultar el catálogo por perfil y administrar usuarios, categorías y bitácora. El portal estilo SIM permite al estudiante consultar cupos, inscribirse, cancelar y recuperar su ficha con folio desde **Mis eventos**. Con la migración de asistencia aplicada, el responsable y los administradores pueden consultar participantes, registrar y corregir la asistencia y descargar la lista en Excel.

Los siguientes flujos del ISR siguen pendientes.

| Flujo | Trabajo pendiente | Cómo verificarlo |
| --- | --- | --- |
| Integración institucional | Acordar con el SIM el mecanismo de autenticación y el origen del padrón y de los espacios. La demo utiliza Supabase Auth y una sala de prueba. | Una identidad institucional autorizada recibe su perfil y el formulario ofrece espacios con claves y aforos oficiales. |

## Antes de publicar

- Rotar en Supabase las contraseñas de demostración que se expusieron en GitHub y entregar los accesos por un canal privado.
- Verificar los flujos habilitados y las restricciones de cada perfil según la [guía de despliegue](DESPLIEGUE.md).
