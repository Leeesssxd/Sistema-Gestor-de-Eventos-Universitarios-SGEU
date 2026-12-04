import { createClient } from '@supabase/supabase-js';
import { api as demoApi, setCsrf } from './api';

export { setCsrf };

const url = import.meta.env.VITE_SUPABASE_URL;
const key = import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY;
const db =
  url && key ? createClient(url, key, { auth: { storageKey: 'sgeu-sim-portal-session' } }) : null;
export const portalConnected = Boolean(db);
const roles = { 1: 'ESTUDIANTE', 2: 'PERSONAL_AUTORIZADO', 3: 'ADMINISTRADOR' };
const columns = {
  title: 'nombre',
  description: 'descripcion',
  date: 'fecha',
  startTime: 'horario_inicio',
  endTime: 'horario_fin',
  spaceId: 'espacio_id',
  categoryId: 'categoria_id',
  capacity: 'capacidad_maxima',
  requiresRegistration: 'requiere_inscripcion',
  requiresAttendance: 'requiere_asistencia',
  registrationDeadline: 'fecha_limite_inscripcion',
  status: 'estado',
  speaker: 'ponente',
  audience: 'publico',
  image: 'imagen',
};
const fields = Object.entries(columns);
const profileColumns = 'id,nombre_completo,correo_institucional,matricula,rol_id,estado_acceso';

function fail(message, status) {
  throw Object.assign(new Error(message), { status });
}

async function result(query) {
  const { data, error } = await query;
  if (error) fail(error.message, error.status);
  return data;
}

function asUser(row) {
  return {
    id: row.id,
    name: row.nombre_completo,
    email: row.correo_institucional,
    control: row.matricula,
    role: roles[row.rol_id],
    status: row.estado_acceso,
  };
}

async function profile(id) {
  const row = await result(
    db.from('usuarios_sgeu').select(profileColumns).eq('id', id).maybeSingle(),
  );
  if (!row || row.estado_acceso !== 'ACTIVO' || !roles[row.rol_id]) {
    fail('Tu cuenta necesita un perfil SGEU activo.', 403);
  }
  return asUser(row);
}

async function login({ email, password }) {
  if (!email || !password)
    fail('Para cambiar de cuenta, cierra sesión e inicia con tu correo y contraseña.', 400);
  const { user } = await result(db.auth.signInWithPassword({ email, password }));
  try {
    const current = await profile(user.id);
    return { user: current };
  } catch (error) {
    await db.auth.signOut({ scope: 'local' });
    throw error;
  }
}

const categories = () =>
  result(db.from('categorias').select('id,name:nombre,active:activa').order('id'));
const spaces = () =>
  result(
    db
      .from('espacios_sim')
      .select('id,name:nombre_espacio,building:edificio,capacity:capacidad_instalada')
      .order('id'),
  );

async function events(user) {
  const selection = [
    'id',
    'organizerId:responsable_id',
    ...fields.map(([field, col]) => field + ':' + col),
  ].join(',');
  const [rows, kind, places, availability] = await Promise.all([
    result(db.from('actividades').select(selection).order('fecha').order('horario_inicio')),
    categories(),
    spaces(),
    result(db.rpc('sgeu_cupos')),
  ]);
  const spotsByEvent = new Map(availability.map((item) => [item.actividad_id, item]));
  return rows.map((row) => {
    const spots = spotsByEvent.get(row.id);
    return {
      ...row,
      status: row.status === 'MODIFICADA' ? 'PUBLICADA' : row.status,
      category: kind.find((item) => item.id === row.categoryId)?.name || '',
      location: places.find((item) => item.id === row.spaceId)?.name || '',
      building: places.find((item) => item.id === row.spaceId)?.building || '',
      organizer: row.organizerId === user.id ? user.name : '',
      registered: spots?.inscritos ?? null,
      registrationOpen: spots?.puedo_inscribirme ?? false,
      registration:
        spots?.mi_id == null
          ? null
          : {
              id: spots.mi_id,
              status: spots.mi_estado,
              folio: spots.mi_folio,
              issuedAt: spots.mi_fecha,
            },
    };
  });
}

async function audit(user) {
  if (user.role !== 'ADMINISTRADOR') return [];
  const rows = await result(
    db
      .from('historial_cambios')
      .select('id,usuario_id,actividad_original,fecha_hora,campo_modificado')
      .order('id', { ascending: false })
      .limit(30),
  );
  return rows.map((row) => ({
    id: row.id,
    action: 'Cambio',
    eventTitle: `Actividad ${row.actividad_original}`,
    detail: row.campo_modificado,
    actor: row.usuario_id === user.id ? user.name : row.usuario_id || 'Sistema',
    createdAt: row.fecha_hora,
  }));
}

const save = (query) => result(query.select('id').single());

// Reuse the same scoped RPCs with either the SIM portal client or the standalone
// events client. Their existing Auth storage and sessions remain independent.
export async function listParticipants(client, eventId) {
  const rows = await result(client.rpc('sgeu_participantes', { p_actividad: Number(eventId) }));
  return rows.map((row) => ({
    id: row.inscripcion_id,
    userId: row.usuario_id,
    name: row.nombre,
    control: row.matricula,
    folio: row.folio,
    status: row.estado_inscripcion,
    attended: row.asistio,
    attendanceStatus: row.estado_asistencia,
    attendanceAt: row.fecha_hora_registro,
    entryTime: row.hora_entrada,
    recordedBy: row.registrado_por,
  }));
}

export async function changeAttendance(client, registrationId, attended) {
  if (typeof attended !== 'boolean') fail('Indica si la persona asistió.', 400);
  const confirmed = await result(
    client.rpc('sgeu_cambiar_asistencia', {
      p_inscripcion: Number(registrationId),
      p_asistio: attended,
    }),
  );
  return {
    ok: true,
    attended: confirmed.asistio,
    attendanceStatus: confirmed.estado_asistencia,
    attendanceAt: confirmed.fecha_hora_registro,
  };
}

function eventChanges(body) {
  return Object.fromEntries(
    fields.map(([field, col]) => [
      col,
      field === 'registrationDeadline'
        ? (body.requiresRegistration && body[field]) || null
        : body[field],
    ]),
  );
}

export async function api(path, { method = 'GET', body = {} } = {}) {
  if (!db) return demoApi(path, { method, body });
  if (path === '/demo/session' && method === 'POST') return login(body);
  if (path === '/logout' && method === 'POST') {
    await result(db.auth.signOut({ scope: 'local' }));
    return { ok: true };
  }

  const { session } = await result(db.auth.getSession());
  if (!session) fail('Inicia sesión para continuar.', 401);
  const user = await profile(session.user.id);
  if (path === '/session') return { user };
  if (path === '/events' && method === 'GET') return events(user);
  if (path === '/bootstrap') {
    const [kind, places] = await Promise.all([categories(), spaces()]);
    return {
      categories: user.role === 'ADMINISTRADOR' ? kind : kind.filter((item) => item.active),
      spaces: places,
    };
  }
  if (path === '/notifications') {
    const list = await result(
      db
        .from('notificaciones')
        .select('id,tipo,mensaje,fecha_hora,leida')
        .order('fecha_hora', { ascending: false }),
    );
    return list.map((item) => ({
      id: item.id,
      title: item.tipo,
      message: item.mensaje,
      read: item.leida,
      createdAt: item.fecha_hora,
    }));
  }
  if (path === '/audit') return audit(user);
  if (path === '/users' && method === 'GET') {
    return (
      await result(db.from('usuarios_sgeu').select(profileColumns).order('nombre_completo'))
    ).map(asUser);
  }
  if (path === '/events' && method === 'POST') {
    return save(db.from('actividades').insert(eventChanges(body)));
  }
  const participants = path.match(/^\/events\/(\d+)\/participants$/);
  if (participants && method === 'GET') {
    return listParticipants(db, participants[1]);
  }
  const attendance = path.match(/^\/registrations\/(\d+)\/attendance$/);
  if (attendance && method === 'POST') {
    return changeAttendance(db, attendance[1], body.attended);
  }
  const registrationChange = path.match(/^\/events\/(\d+)\/register$/);
  if (registrationChange && ['POST', 'DELETE'].includes(method)) {
    const id = await result(
      db.rpc('sgeu_cambiar_inscripcion', {
        p_actividad: Number(registrationChange[1]),
        p_inscribir: method === 'POST',
      }),
    );
    return { ok: true, id };
  }
  const ticket = path.match(/^\/registrations\/(\d+)\/ticket$/);
  if (ticket && method === 'GET') {
    const event = (await events(user)).find(
      (entry) =>
        entry.status !== 'CANCELADA' &&
        entry.registration?.status === 'ACTIVA' &&
        String(entry.registration.id) === ticket[1],
    );
    if (!event) fail('No se encontró una inscripción activa de tu cuenta.', 404);
    return {
      registrationId: event.registration.id,
      folio: event.registration.folio,
      issuedAt: event.registration.issuedAt,
      student: user,
      event,
      mode: 'supabase',
    };
  }
  const eventMatch = path.match(/^\/events\/(\d+)(?:\/(publish|cancel))?$/);
  if (eventMatch) {
    const [, id, action] = eventMatch;
    if ((!action && method === 'PUT') || (action && method === 'POST')) {
      const changes = action
        ? { estado: action === 'publish' ? 'PUBLICADA' : 'CANCELADA' }
        : eventChanges(body);
      return save(db.from('actividades').update(changes).eq('id', id));
    }
  }
  if (path === '/categories' && method === 'POST') {
    return save(db.from('categorias').insert({ nombre: body.name }));
  }
  const category = path.match(/^\/categories\/(\d+)$/);
  if (category && method === 'PATCH') {
    return save(db.from('categorias').update({ activa: body.active }).eq('id', category[1]));
  }
  const person = path.match(/^\/users\/([\da-f-]+)$/i);
  if (person && method === 'PATCH') {
    const changes = body.role
      ? { rol_id: Number(Object.keys(roles).find((id) => roles[id] === body.role)) }
      : { estado_acceso: body.status };
    return save(db.from('usuarios_sgeu').update(changes).eq('id', person[1]));
  }
  fail('Esta acción todavía no está habilitada en la base compartida.', 501);
}
