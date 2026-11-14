// Adaptador temporal: esta entrega funciona sin API, Express ni SQLite.
// Los datos de muestra viven solamente en localStorage del navegador.
const DATA_KEY = 'sgeu-frontend-data';
const SESSION_KEY = 'sgeu-frontend-session';

const users = {
  ESTUDIANTE: {
    id: 'student',
    name: 'Alex Rivera',
    email: 'alex@demo.local',
    control: 'DEMO-001',
    role: 'ESTUDIANTE',
    status: 'ACTIVO',
  },
  PERSONAL_AUTORIZADO: {
    id: 'organizer',
    name: 'Mariana Torres',
    email: 'mariana@demo.local',
    control: null,
    role: 'PERSONAL_AUTORIZADO',
    status: 'ACTIVO',
  },
  ADMINISTRADOR: {
    id: 'admin',
    name: 'Administración SGEU',
    email: 'admin@demo.local',
    control: null,
    role: 'ADMINISTRADOR',
    status: 'ACTIVO',
  },
};

const future = (days) => {
  const date = new Date();
  date.setDate(date.getDate() + days);
  return date.toISOString().slice(0, 10);
};

const initialData = () => ({
  categories: ['Conferencia', 'Taller', 'Tecnología', 'Cultura', 'Deporte'].map((name, index) => ({
    id: index + 1,
    name,
    active: true,
  })),
  spaces: [
    ['Auditorio Heber Soto Fierro', 'Edificio I', 250],
    ['Laboratorio de Sistemas', 'Edificio K', 35],
    ['Sala Audiovisual', 'Posgrado', 60],
    ['Gimnasio del campus', 'Área deportiva', 600],
    ['Explanada principal', 'Campus Morelia', 400],
  ].map(([name, building, capacity], index) => ({ id: index + 1, name, building, capacity })),
  events: [
    [
      'Ideas que transforman: inteligencia artificial',
      'Una conferencia sobre IA, aprendizaje y proyectos reales.',
      1,
      1,
      6,
      '10:00',
      '12:00',
      120,
      'Dra. Valeria Méndez',
      'talk',
    ],
    [
      'De cero a tu primera app con React',
      'Taller práctico para crear una aplicación con componentes y estados.',
      2,
      2,
      8,
      '09:00',
      '12:00',
      35,
      'Ing. Pablo Ríos',
      'tech',
    ],
    [
      'Hackatón: construye el próximo cambio',
      'Forma equipo y crea una solución para un reto de tu comunidad.',
      3,
      3,
      11,
      '08:00',
      '18:00',
      60,
      'Comunidad de innovación ITM',
      'tech',
    ],
    [
      'Entre notas: tarde de música en el Tec',
      'Actividad abierta para disfrutar del talento de nuestra comunidad.',
      4,
      5,
      10,
      '16:00',
      '19:00',
      200,
      'Colectivo cultural del campus',
      'culture',
    ],
    [
      'Muévete Tec: torneo de básquetbol',
      'Jornada deportiva para la comunidad estudiantil.',
      5,
      4,
      13,
      '10:00',
      '14:00',
      80,
      'Coordinación deportiva',
      'sport',
    ],
    [
      'Ciberseguridad en la vida universitaria',
      'Sesión práctica para cuidar cuentas y dispositivos.',
      3,
      3,
      20,
      '10:00',
      '12:00',
      60,
      'Ing. Daniel Vega',
      'tech',
    ],
  ].map(
    (
      [title, description, categoryId, spaceId, days, startTime, endTime, capacity, speaker, image],
      index,
    ) => ({
      id: index + 1,
      title,
      description,
      categoryId,
      spaceId,
      date: future(days),
      startTime,
      endTime,
      capacity,
      speaker,
      image,
      status: index === 5 ? 'BORRADOR' : 'PUBLICADA',
      organizerId: 'organizer',
      organizer: 'Mariana Torres',
      audience: 'Comunidad Tec',
      requiresRegistration: index !== 3,
      requiresAttendance: index !== 3,
    }),
  ),
  registrations: [
    {
      id: 1,
      eventId: 2,
      userId: 'student',
      status: 'ACTIVA',
      folio: 'SGEU-DEMO-001',
      attended: false,
    },
  ],
  notifications: [
    {
      id: 1,
      userId: 'student',
      eventId: 2,
      title: 'Tu lugar está listo',
      message: 'Ya estás en el taller de React.',
      read: false,
      createdAt: new Date().toISOString(),
    },
  ],
  audit: [],
});

const clone = (value) => JSON.parse(JSON.stringify(value));
const data = () => {
  try {
    return JSON.parse(localStorage.getItem(DATA_KEY)) || initialData();
  } catch {
    return initialData();
  }
};
const save = (value) => localStorage.setItem(DATA_KEY, JSON.stringify(value));
const fail = (message, status = 400) => Object.assign(new Error(message), { status });
const activeUser = () => {
  try {
    const user = JSON.parse(sessionStorage.getItem(SESSION_KEY));
    if (user) return user;
  } catch {}
  throw fail('Tu sesión terminó. Entra desde el SIM de demostración.', 401);
};
const decorate = (store, user) =>
  store.events
    .filter((item) => user.role !== 'ESTUDIANTE' || item.status !== 'BORRADOR')
    .map((item) => {
      const registration = store.registrations.find(
        (row) => row.eventId === item.id && row.userId === user.id,
      );
      return {
        ...item,
        registered: store.registrations.filter(
          (row) => row.eventId === item.id && row.status === 'ACTIVA',
        ).length,
        registration: registration
          ? {
              id: registration.id,
              status: registration.status,
              folio: registration.folio,
              attended: registration.attended,
            }
          : null,
      };
    });
const audit = (store, user, eventId, action, detail) =>
  store.audit.unshift({
    id: Date.now(),
    eventId,
    actor: user.name,
    action,
    detail,
    createdAt: new Date().toISOString(),
  });

export function setCsrf() {}

export async function api(path, options = {}) {
  const method = options.method || 'GET';
  const body = options.body || {};
  if (path === '/demo/session') {
    const user = users[body.role];
    if (!user) throw fail('Selecciona un perfil válido.');
    sessionStorage.setItem(SESSION_KEY, JSON.stringify(user));
    return { user: clone(user), csrfToken: 'frontend-only' };
  }
  if (path === '/session') return { user: clone(activeUser()), csrfToken: 'frontend-only' };
  if (path === '/logout') {
    sessionStorage.removeItem(SESSION_KEY);
    return { ok: true };
  }

  const user = activeUser();
  const store = data();
  if (path === '/bootstrap')
    return {
      categories: clone(store.categories),
      spaces: clone(store.spaces),
      users: user.role === 'ADMINISTRADOR' ? clone(Object.values(users)) : [],
      roleLabels: {},
    };
  if (path === '/events' && method === 'GET') return clone(decorate(store, user));
  if (path === '/notifications' && method === 'GET')
    return clone(store.notifications.filter((item) => item.userId === user.id));
  if (path === '/notifications/read') {
    store.notifications
      .filter((item) => item.userId === user.id)
      .forEach((item) => (item.read = true));
    save(store);
    return { ok: true };
  }
  if (path === '/audit') return clone(store.audit);
  if (path === '/users') return clone(Object.values(users));

  const eventMatch = path.match(/^\/events\/(\d+)(?:\/(register|publish|cancel|participants))?$/);
  if (eventMatch) {
    const id = Number(eventMatch[1]);
    const action = eventMatch[2];
    const item = store.events.find((entry) => entry.id === id);
    if (!item) throw fail('La actividad no existe.', 404);
    if (action === 'register' && method === 'POST') {
      if (user.role !== 'ESTUDIANTE')
        throw fail('Las inscripciones corresponden al perfil estudiante.', 403);
      const previous = store.registrations.find(
        (row) => row.eventId === id && row.userId === user.id,
      );
      if (previous?.status === 'ACTIVA') throw fail('Ya tienes un lugar en esta actividad.', 409);
      if (
        store.registrations.filter((row) => row.eventId === id && row.status === 'ACTIVA').length >=
        item.capacity
      )
        throw fail('Los lugares se han agotado.', 409);
      const registration = previous || {
        id: Date.now(),
        eventId: id,
        userId: user.id,
        folio: `SGEU-${Date.now().toString().slice(-6)}`,
      };
      registration.status = 'ACTIVA';
      registration.attended = false;
      if (!previous) store.registrations.push(registration);
      store.notifications.unshift({
        id: Date.now() + 1,
        userId: user.id,
        eventId: id,
        title: '¡Tu lugar está confirmado!',
        message: `Te esperamos en ${item.title}.`,
        read: false,
        createdAt: new Date().toISOString(),
      });
      audit(store, user, id, 'INSCRIPCIÓN', `Folio ${registration.folio}.`);
      save(store);
      return clone(registration);
    }
    if (action === 'register' && method === 'DELETE') {
      const row = store.registrations.find(
        (entry) => entry.eventId === id && entry.userId === user.id && entry.status === 'ACTIVA',
      );
      if (!row) throw fail('No tienes una inscripción activa.', 404);
      row.status = 'CANCELADA';
      save(store);
      return { ok: true };
    }
    if (action === 'publish') {
      item.status = 'PUBLICADA';
      audit(store, user, id, 'PUBLICACIÓN', item.title);
      save(store);
      return { ok: true };
    }
    if (action === 'cancel') {
      item.status = 'CANCELADA';
      audit(store, user, id, 'CANCELACIÓN', item.title);
      save(store);
      return { ok: true };
    }
    if (action === 'participants')
      return clone(
        store.registrations
          .filter((row) => row.eventId === id)
          .map((row) => ({
            ...row,
            name: row.userId === 'student' ? 'Alex Rivera' : 'Participante',
            control: 'DEMO-001',
          })),
      );
  }
  const ticket = path.match(/^\/registrations\/(\d+)\/ticket$/);
  if (ticket) {
    const row = store.registrations.find((entry) => entry.id === Number(ticket[1]));
    const item = decorate(store, user).find((entry) => entry.id === row.eventId);
    return {
      registrationId: row.id,
      folio: row.folio,
      student: clone(users.ESTUDIANTE),
      event: clone(item),
      issuedAt: new Date().toISOString(),
      mode: 'frontend-only',
    };
  }
  const attendance = path.match(/^\/registrations\/(\d+)\/attendance$/);
  if (attendance) {
    const row = store.registrations.find((entry) => entry.id === Number(attendance[1]));
    row.attended = Boolean(body.attended);
    save(store);
    return clone(row);
  }
  throw fail('Esta función no está incluida en el avance frontend.', 404);
}
