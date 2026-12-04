# Base de datos de Gestión de Eventos

El módulo utiliza PostgreSQL para las actividades y Supabase Auth para identificar a cada usuario. Las políticas de seguridad por fila (RLS) aplican en la base de datos los permisos del perfil activo.

## Preparar un proyecto nuevo

Desde el editor SQL de un proyecto Supabase vacío, ejecuta los archivos en este orden:

1. [Esquema de eventos](migrations/202611140001_eventos.sql). Crea las tablas, las relaciones, los roles, las políticas y los disparadores.
2. [Permisos de administración](migrations/202611140002_perfiles.sql). Habilita la gestión de perfiles y categorías y la consulta de la bitácora.
3. [Inscripciones](migrations/202612010001_inscripciones.sql). Habilita la consulta de cupos e inscripciones propias y permite que un estudiante activo se inscriba o cancele. La base aplica el aforo y el plazo de inscripción.
4. [Asistencia](migrations/202612030001_asistencias.sql). Permite al responsable y a los administradores consultar inscripciones, registrar asistencia y corregirla con historial.
5. [Datos de desarrollo](seed.sql). Añade una sala de prueba para poder asignar espacio a los primeros eventos.

En una instancia compartida, aplica las migraciones pendientes en el mismo orden. Conserva los espacios existentes. El catálogo institucional deberá provenir de una fuente autorizada del Tec.

## Dar acceso a una persona

En **Authentication → Users**, crea o identifica una cuenta confirmada y copia su UUID. Para una cuenta nueva, ejecuta la siguiente consulta con su UUID, nombre y rol. Los valores del catálogo son `1` para estudiante, `2` para personal autorizado y `3` para administrador.

```sql
insert into public.usuarios_sgeu (id, nombre_completo, correo_institucional, rol_id)
select id, 'Nombre de la persona', email, 2
from auth.users
where id = 'UUID-DE-LA-CUENTA'::uuid
returning id, rol_id;
```

Comprueba que la consulta devuelve una fila con el rol previsto. Una cuenta con el perfil de personal autorizado puede crear el primer evento.

## Conectar el frontend

Copia [la plantilla](../frontend/.env.example) a `frontend/.env.local`. Completa ambos valores con los del mismo proyecto:

```dotenv
VITE_SUPABASE_URL=https://<referencia-del-proyecto>.supabase.co
VITE_SUPABASE_PUBLISHABLE_KEY=<clave-publicable-del-proyecto>
```

Vite expone las variables `VITE_` al navegador. Usa la clave publicable del proyecto para este archivo y reserva las claves administrativas para el servidor. Inicia o reinicia el [frontend](../README-frontend.md).

## Comprobar la instalación

1. Entra como personal autorizado, crea dos borradores y recarga el catálogo. Ambos deben seguir en **Mis actividades**.
2. Elimina uno y publica el otro con fecha futura, cupo y registro habilitado. En otra sesión, abre el portal estilo SIM como estudiante y comprueba que el evento aparece en **Eventos disponibles**.
3. Inscríbete, vuelve a iniciar sesión y comprueba que **Mis eventos** conserva el folio de la ficha descargable. Cancela tu inscripción y confirma que se libera el cupo.
4. En un evento con inscripción y asistencia habilitadas, abre **Asistencia** con la cuenta responsable. Marca a una persona inscrita, cierra y vuelve a abrir la lista. Corrige el registro y verifica el archivo de **Descargar Excel (.xlsx)**.
5. Cambia el horario con la cuenta responsable y recarga la vista del estudiante. Comprueba el nuevo horario y luego cancela el evento.
6. Entra como administrador y revisa los cambios en **Bitácora**.

Los borradores admiten eliminación física. La cancelación de un evento publicado conserva su historial. Los flujos pendientes se describen en [PENDIENTES.md](../PENDIENTES.md).
