# Avance frontend SGEU

Prototipo React y Vite del módulo de eventos universitarios, con apariencia inspirada en el SIM. Incluye perfiles de demostración, catálogo, búsqueda, inscripciones, avisos, fichas y vistas de gestión. Algunas acciones administrativas aún están pendientes.

## Ejecutar

```powershell
npm install
npm start
```

Abre http://127.0.0.1:5173/. En Windows también puedes ejecutar `./INICIAR-FRONTEND.ps1`. Requiere Node.js 20.19+ o 22.12+ y npm. Para detenerlo usa Ctrl+C.

Los datos son ficticios y se guardan localmente en el navegador. No hay backend ni base de datos conectados; el acceso al SIM es una simulación. `frontend/src/main.jsx` reúne las pantallas y `frontend/src/services/api.js` simula los datos y acciones disponibles.
