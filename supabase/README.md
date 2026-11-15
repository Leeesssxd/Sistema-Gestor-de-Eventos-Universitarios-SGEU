# Gestión de Eventos

## Configuración con un proyecto Supabase de desarrollo

1. Ejecutar supabase/migrations/202611140001_eventos.sql una vez en SQL Editor de un proyecto nuevo. Después, ejecutar supabase/migrations/202611140002_perfiles.sql para habilitar la administración de usuarios, categorías y bitácora por rol.
2. Para desarrollo, ejecutar supabase/seed.sql. Para el campus, cargar espacios_sim desde el catálogo oficial con clave_salon_siae, nombre_espacio, edificio y capacidad_instalada.
3. En Authentication > Users crear y confirmar una cuenta de prueba. Copiar su UUID y ejecutar el siguiente SQL sustituyendo el UUID y el nombre. Usar rol 1 para estudiantes, 2 para personal autorizado o 3 para administración.

```sql
insert into public.usuarios_sgeu (id, nombre_completo, correo_institucional, rol_id)
select id, 'Responsable de prueba', email, 2
from auth.users where id = 'UUID-DE-LA-CUENTA'::uuid
returning id, rol_id;
```

4. Desde avance-frontend copiar frontend/.env.example a frontend/.env.local. Configurar VITE_SUPABASE_URL con la URL del proyecto y VITE_SUPABASE_PUBLISHABLE_KEY con su clave publicable o anon. Las credenciales administrativas son exclusivas del servidor.
5. En avance-frontend ejecutar npm ci y npm run dev. Abrir http://127.0.0.1:5173/?modulo=eventos e iniciar sesión con la cuenta confirmada. La ruta principal también abre el módulo cuando hay una URL configurada. El portal de demostración se conserva en ?modulo=demo.

## Prueba desde la interfaz

Crear dos borradores, recargar y verificar que ambos aparecen. Eliminar uno, editar y publicar el otro. Con una segunda sesión de estudiante comprobar que aparece el evento publicado y que no hay controles de edición. Modificar el horario con la cuenta responsable, recargar la vista de estudiante y verificar el cambio. Cancelar el evento y comprobar su estado. Las modificaciones y cancelaciones generan avisos para las inscripciones activas. Revisar la consola y las solicitudes de red durante la prueba.

Los borradores admiten eliminación física. Los eventos publicados se cancelan para conservar inscripciones e historial. La identidad se valida con Supabase Auth y el rol se asigna en usuarios_sgeu. La integración con un proveedor SIM institucional requiere su contrato de autenticación. Las pantallas de demostración siguen usando datos locales independientes.
