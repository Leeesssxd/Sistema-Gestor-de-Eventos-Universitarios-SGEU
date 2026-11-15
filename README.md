# SGEU — Sistema Gestor de Eventos Universitarios

Módulo académico de Gestión de Eventos del Instituto Tecnológico de Morelia. La interfaz permite consultar eventos, gestionar actividades y administrar el catálogo según el perfil que inicia sesión.

## Ejecutar el proyecto

Con Node.js 20.19+ o 22.12+, desde la raíz del repositorio:

```bash
cd avance-frontend
npm ci
npm run dev
```

Abre [Gestión de Eventos](http://127.0.0.1:5173/?modulo=eventos). La copia de desarrollo en OneDrive ya tiene la conexión configurada. En una copia nueva, configura la URL y la clave publicable en `avance-frontend/frontend/.env.local` siguiendo la [guía de Supabase](supabase/README.md).

## Cuentas de prueba del proyecto de desarrollo

Estas cuentas inician sesión en el proyecto Supabase de demostración. Los cambios se guardan y son visibles para los demás participantes.

| Perfil | Correo | Contraseña | Qué probar |
| --- | --- | --- | --- |
| Estudiante | `sgeu.estudiante.4101@example.org` | `JZRKG25Ar9bxiADR6E26a7!` | Buscar actividades y filtrar por categoría o fecha. |
| Personal autorizado | `sgeu.personal.1fab@example.org` | `/8Ws0l0f5S9FicudGKFpa7!` | Abrir Mis actividades, crear un borrador y editarlo. |
| Administrador | `sgeu.admin.e6ac@example.org` | `m1BWHkWRlRTwE+KQrm/Oa7!` | Consultar la bitácora y gestionar usuarios, permisos y categorías. |

Cierra la sesión antes de cambiar de perfil. También puedes explorar la [demo con datos locales](http://127.0.0.1:5173/?modulo=demo) sin configurar Supabase.

Consulta los [pendientes del módulo](PENDIENTES.md) para conocer los flujos del ISR que faltan en la versión conectada.
