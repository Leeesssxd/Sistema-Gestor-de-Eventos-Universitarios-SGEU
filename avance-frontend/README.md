# Frontend de SGEU

Aplicación React y Vite del módulo de Gestión de Eventos. Estudiantes, responsables y administradores acceden a vistas distintas según su perfil.

## Desarrollo local

Desde la raíz del repositorio, instala las dependencias y arranca Vite:

```bash
cd avance-frontend
npm ci
npm run dev
```

El servidor escucha en el puerto 5173. Para detenerlo, presiona Ctrl+C. Desde la misma carpeta, `npm run build` genera la compilación de producción en `frontend/dist/`.

## Elegir una vista

| Entrada | Datos y acceso |
| --- | --- |
| [Demostración local](http://127.0.0.1:5173/?modulo=demo) | Selección de perfil y datos simulados en el navegador. Permite explorar la interfaz sin configurar servicios. |
| [Gestión de Eventos](http://127.0.0.1:5173/?modulo=eventos) | Autenticación y datos de Supabase. El rol asignado a la cuenta determina qué actividades puede consultar o gestionar. |

Para conectar el frontend, copia [la plantilla de entorno](frontend/.env.example) a `frontend/.env.local`, completa la URL y la clave publicable del proyecto y reinicia Vite. La [guía de base de datos](../supabase/README.md) explica cómo preparar el esquema y asignar perfiles.

## Dónde hacer cambios

- [main.jsx](frontend/src/main.jsx) contiene el punto de entrada, componentes compartidos y pantallas de demostración.
- [EventosSupabase.jsx](frontend/src/EventosSupabase.jsx) conecta la autenticación, el catálogo y los formularios con la base de datos.
- [AdministracionEventos.jsx](frontend/src/AdministracionEventos.jsx) reúne la gestión de usuarios, categorías y bitácora.
- [services/api.js](frontend/src/services/api.js) gestiona los datos de la demostración local.

El [README general](../README.md) contiene las cuentas compartidas y los pasos para una primera visita.
