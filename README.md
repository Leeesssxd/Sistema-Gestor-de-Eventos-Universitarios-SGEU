# SGEU — Sistema Gestor de Eventos Universitarios

SGEU es un proyecto académico del Instituto Tecnológico de Morelia. El módulo de Gestión de Eventos permite a estudiantes consultar el catálogo, al personal autorizado organizar actividades y a administradores gestionar usuarios, categorías y permisos.

## Primer recorrido

Para explorar la interfaz con datos de ejemplo, se necesitan Git, Node.js 22.12 o posterior y npm. Ejecuta estos comandos desde la carpeta donde quieras clonar el proyecto:

```bash
git clone https://github.com/Leeesssxd/Sistema-Gestor-de-Eventos-Universitarios-SGEU.git
cd Sistema-Gestor-de-Eventos-Universitarios-SGEU/avance-frontend
npm ci
npm run dev
```

Abre la [demostración local](http://127.0.0.1:5173/?modulo=demo) y elige un perfil. Los datos de este recorrido se guardan en el navegador.

## Trabajar con datos compartidos

El módulo conectado usa Supabase Auth para iniciar sesión y PostgreSQL para conservar las actividades entre sesiones. Si el equipo ya tiene un proyecto configurado, solicita a quien lo administra la URL del proyecto y su clave publicable. Para preparar una instancia propia, sigue la [guía de Supabase](supabase/README.md).

Configura ambas variables en `avance-frontend/frontend/.env.local`, reinicia el servidor de desarrollo y abre [Gestión de Eventos](http://127.0.0.1:5173/?modulo=eventos).

## Perfiles del entorno de demostración compartido

Las siguientes cuentas pertenecen al proyecto de demostración compartido. Para usarlas, el frontend debe apuntar a ese proyecto. Cada instancia nueva de Supabase requiere sus propias cuentas y perfiles. Los cambios realizados en el entorno compartido son visibles para sus participantes.

| Perfil | Correo | Contraseña | Qué probar |
| --- | --- | --- | --- |
| Estudiante | `sgeu.estudiante.4101@example.org` | `JZRKG25Ar9bxiADR6E26a7!` | Buscar actividades y filtrar por categoría o fecha. |
| Personal autorizado | `sgeu.personal.1fab@example.org` | `/8Ws0l0f5S9FicudGKFpa7!` | Abrir Mis actividades, crear un borrador y editarlo. |
| Administrador | `sgeu.admin.e6ac@example.org` | `m1BWHkWRlRTwE+KQrm/Oa7!` | Consultar la bitácora y gestionar usuarios, permisos y categorías. |

Cierra la sesión para probar otro rol.

## Documentación

- [Guía del frontend](avance-frontend/README.md)
- [Instalación y verificación de la base de datos](supabase/README.md)
- [Funcionalidades pendientes del módulo](PENDIENTES.md)
