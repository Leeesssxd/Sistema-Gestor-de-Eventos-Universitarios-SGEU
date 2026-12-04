# Despliegue de SGEU

El SGEU usa Supabase Auth y PostgreSQL del proyecto de demostración. En Render, Express sirve la compilación de React y reenvía las solicitudes de Auth y datos a Supabase con la sesión de cada usuario. En Vercel, el frontend estático se conecta directamente a Supabase.

| Variable | Valor |
| --- | --- |
| `VITE_SUPABASE_URL` | `https://uxkjjjvdzsdofcmmnvgo.supabase.co` |
| `VITE_SUPABASE_PUBLISHABLE_KEY` | Clave **Publishable** del mismo proyecto, en el panel de Supabase |

Las variables se incorporan al compilar. Si cambias alguna, vuelve a desplegar. Usa únicamente la clave publicable para Vite.

## Render

Importa la rama que contenga `render.yaml` como Blueprint y proporciona `VITE_SUPABASE_PUBLISHABLE_KEY`. Para configurarlo manualmente, selecciona **Web Service**, deja la raíz del repositorio como directorio raíz y agrega estas opciones:

| Opción | Valor |
| --- | --- |
| Build Command | `npm ci --include=dev && npm run build:server` |
| Start Command | `npm run start:server` |
| Health Check Path | `/health` |
| `SUPABASE_URL` | `https://uxkjjjvdzsdofcmmnvgo.supabase.co` |
| `VITE_SUPABASE_PUBLISHABLE_KEY` | Clave publicable del proyecto |

Render provee el puerto y la URL pública. Para probar el mismo servidor localmente, configura `frontend/.env.local` con la URL y clave de la tabla inicial y, desde la raíz del proyecto, ejecuta `npm ci`, `npm run build:server` y `npm run start:server`. Abre http://127.0.0.1:4180/ para entrar al portal estilo SIM con una cuenta de Supabase. La URL anterior con `?modulo=demo` abre el mismo portal. La simulación local solo se usa en compilaciones sin configuración de Supabase.

## Vercel

Importa el repositorio, deja la raíz del repositorio como **Root Directory**, selecciona Node.js 24.x y añade las dos variables de la tabla en **Environment Variables**. `vercel.json` fija la instalación, la compilación y la carpeta de salida.

## Comprobación

1. Verifica el esquema con `supabase/verificar-esquema.sql` y aplica las [migraciones pendientes](supabase/README.md) al mismo proyecto que utilizará el despliegue. Aplica las migraciones de inscripciones y asistencia antes de publicar esta compilación.
2. Abre la raíz del sitio para entrar al portal estilo SIM y prueba el catálogo con una cuenta de estudiante. Usa un evento de prueba publicado, futuro y con inscripción habilitada. Inscríbete, recarga la página y abre la ficha en **Mis eventos**. Cancela la inscripción y comprueba que se recupera el lugar.
3. Verifica el acceso con las cuentas de personal autorizado y administrador. Prueba el pase de lista en un evento con asistencia habilitada y descarga el archivo `.xlsx`. Entrega los datos de acceso de demostración por un canal privado.

El portal conectado conserva su acceso mediante Supabase Auth. El inicio de sesión institucional y el catálogo oficial de espacios requieren una integración autorizada con el SIM del Tec.
