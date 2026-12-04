import AttendanceModal from './AttendanceModal.jsx';
import { changeAttendance, listParticipants } from './services/portal-api';
import AdministracionEventos from './AdministracionEventos.jsx';
import React, { useEffect, useState } from 'react';
import {
  CalendarBlank,
  Clock,
  MapPin,
  MagnifyingGlass,
  SealCheck,
  SignOut,
  CaretRight,
} from '@phosphor-icons/react';
import './styles/portal-eventos.css';
import { createClient } from '@supabase/supabase-js';

const url = import.meta.env.VITE_SUPABASE_URL;
const key = import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY;
const db = url && key ? createClient(url, key) : null;
const loadParticipants = (eventId) => listParticipants(db, eventId);
const saveAttendance = (registrationId, attended) => changeAttendance(db, registrationId, attended);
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
async function result(query) {
  const { data, error } = await query;
  if (error)
    throw new Error(
      error.code === '23P01' ? 'El espacio ya está ocupado en ese horario.' : error.message,
    );
  return data;
}
const selection = [
  'id',
  'organizerId:responsable_id',
  ...Object.entries(columns).map(([field, col]) => field + ':' + col),
].join(',');
export default function EventosSupabase({ EventForm, Welcome, Modal, imageSrc, statusLabel }) {
  const [session, setSession] = useState(null);
  const [profile, setProfile] = useState(null);
  const [meta, setMeta] = useState({ categories: [], spaces: [] });
  const [events, setEvents] = useState([]);
  const [form, setForm] = useState(null);
  const [attendanceEvent, setAttendanceEvent] = useState(null);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState('');
  const [notices, setNotices] = useState([]);
  useEffect(() => {
    if (!db) return;
    const { data } = db.auth.onAuthStateChange((_, current) => setSession(current));
    return () => data.subscription.unsubscribe();
  }, []);
  const [section, setSection] = useState('Eventos');
  const [category, setCategory] = useState('');
  const [date, setDate] = useState('');
  const admin = profile?.rol_id === 3;
  const staff = profile?.rol_id === 2;
  const heading = admin
    ? 'Administración de eventos'
    : staff
      ? 'Mis actividades'
      : profile
        ? 'Eventos disponibles'
        : 'Gestión de Eventos';
  const [search, setSearch] = useState('');
  const [filter, setFilter] = useState('Todos');
  const filters = {
    Todos: null,
    Publicados: ['PUBLICADA', 'MODIFICADA'],
    Borradores: ['BORRADOR'],
    Cerrados: ['CANCELADA', 'FINALIZADA'],
  };
  const visibleEvents = events.filter(
    (event) =>
      (!staff || event.organizerId === session?.user.id) &&
      (!category || event.categoryId === Number(category)) &&
      (!date || event.date === date) &&
      (!filters[filter] || filters[filter].includes(event.status)) &&
      event.title.toLocaleLowerCase('es').includes(search.trim().toLocaleLowerCase('es')),
  );
  const uid = session?.user.id;
  const list = () =>
    result(db.from('actividades').select(selection).order('fecha').order('horario_inicio'));
  useEffect(() => {
    let active = true;
    setSection('Eventos');
    setCategory('');
    setDate('');
    setSearch('');
    setFilter('Todos');
    setProfile(null);
    setForm(null);
    setAttendanceEvent(null);
    setEvents([]);
    setNotices([]);
    if (!uid) return;
    Promise.all([
      result(db.from('usuarios_sgeu').select('rol_id,nombre_completo').eq('id', uid).maybeSingle()),
      result(db.from('categorias').select('id,name:nombre,active:activa').order('id')),
      result(
        db
          .from('espacios_sim')
          .select('id,name:nombre_espacio,capacity:capacidad_instalada')
          .order('id'),
      ),
      list(),
      result(
        db.from('notificaciones').select('id,mensaje').order('fecha_hora', { ascending: false }),
      ),
    ])
      .then(([person, categories, spaces, rows, alerts]) => {
        if (!active) return;
        setProfile(person);
        setMeta({ categories, spaces });
        setEvents(rows);
        setNotices(alerts);
        setMessage(person ? '' : 'Tu cuenta necesita un perfil SGEU activo.');
      })
      .catch((error) => {
        if (active) setMessage(error.message);
      });
    return () => {
      active = false;
    };
  }, [uid]);
  async function run(action) {
    setBusy(true);
    setMessage('');
    try {
      await action();
    } catch (error) {
      setMessage(error.message);
    } finally {
      setBusy(false);
    }
  }
  async function mutate(query) {
    await result(query.select('id').single());
    setForm(null);
    setEvents(await list());
    setMessage('Cambios guardados.');
  }
  const manager = profile?.rol_id >= 2;
  if (!session)
    return (
      <Welcome
        busy={busy}
        message={message}
        onLogin={(credentials) =>
          run(async () => {
            if (!db) throw new Error('Falta configurar la conexión con Supabase.');
            await result(db.auth.signInWithPassword(credentials));
          })
        }
      />
    );
  return (
    <main className="eventos-workspace">
      <header className="eventos-header">
        <img
          src="/images/portal-logos.png"
          alt="Tecnológico Nacional de México e Instituto Tecnológico de Morelia"
        />
        <div>
          {profile?.nombre_completo || session.user.email}
          <button
            className="button secondary"
            disabled={busy}
            onClick={() => run(() => result(db.auth.signOut()))}
          >
            <SignOut size={18} /> Cerrar sesión
          </button>
        </div>
      </header>
      <div className="portal-heading">
        <h1>
          <SealCheck weight="fill" /> {heading}
        </h1>
      </div>
      <div className="portal-path">
        <span>
          {admin
            ? 'Administración'
            : staff
              ? 'Personal autorizado'
              : profile
                ? 'Portal estudiantil'
                : 'SGEU'}
        </span>
        <CaretRight size={14} />
        <strong>{section}</strong>
      </div>
      <div className="eventos-content">
        {admin && (
          <nav className="portal-filters" aria-label="Administración">
            {['Eventos', 'Usuarios', 'Categorías', 'Bitácora'].map((name) => (
              <button key={name} aria-pressed={section === name} onClick={() => setSection(name)}>
                {name}
              </button>
            ))}
          </nav>
        )}
        {admin && section !== 'Eventos' ? (
          <AdministracionEventos
            key={section}
            section={section}
            db={db}
            result={result}
            uid={uid}
            meta={meta}
            refreshCategories={async () => {
              const categories = await result(
                db.from('categorias').select('id,name:nombre,active:activa').order('id'),
              );
              setMeta((m) => ({ ...m, categories }));
            }}
          />
        ) : (
          <>
            <div className="eventos-toolbar">
              <label className="portal-search">
                <MagnifyingGlass size={20} />
                <input
                  type="search"
                  aria-label="Buscar eventos por título"
                  placeholder="Buscar evento…"
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                />
              </label>
              {profile?.rol_id === 1 && (
                <>
                  <label>
                    Categoría
                    <select
                      aria-label="Categoría"
                      value={category}
                      onChange={(e) => setCategory(e.target.value)}
                    >
                      <option value="">Todas</option>
                      {meta.categories.map((c) => (
                        <option value={c.id} key={c.id}>
                          {c.name}
                        </option>
                      ))}
                    </select>
                  </label>
                  <label>
                    Fecha
                    <input type="date" value={date} onChange={(e) => setDate(e.target.value)} />
                  </label>
                </>
              )}
              {manager && !form && (
                <button className="button primary" disabled={busy} onClick={() => setForm({})}>
                  Crear evento
                </button>
              )}
            </div>
            {form && (
              <Modal
                open
                title={form.id ? 'Editar evento' : 'Crear evento'}
                onClose={() => setForm(null)}
                className="form-modal"
              >
                <EventForm
                  initial={form}
                  meta={meta}
                  busy={busy}
                  onSubmit={(data) =>
                    run(async () => {
                      const body = Object.fromEntries(
                        Object.entries(columns).map(([field, col]) => [
                          col,
                          field === 'registrationDeadline'
                            ? (data.requiresRegistration && data[field]) || null
                            : data[field],
                        ]),
                      );
                      await mutate(
                        form.id
                          ? db.from('actividades').update(body).eq('id', form.id)
                          : db.from('actividades').insert(body),
                      );
                    })
                  }
                />
                <p role="status">{message}</p>
              </Modal>
            )}
            {profile && !form && (
              <section aria-label="Eventos">
                <div className="portal-filters" role="group" aria-label="Filtrar por estado">
                  {Object.keys(filters)
                    .filter((name) => manager || name !== 'Borradores')
                    .map((name) => (
                      <button
                        key={name}
                        aria-pressed={name === filter}
                        onClick={() => setFilter(name)}
                      >
                        {name}
                      </button>
                    ))}
                </div>
                <div className="portal-cards">
                  {!visibleEvents.length && (
                    <p>
                      {search || filter !== 'Todos'
                        ? 'Ningún evento coincide con la búsqueda.'
                        : 'No hay eventos disponibles.'}
                    </p>
                  )}
                  {visibleEvents.map((event) => (
                    <article className="portal-card" key={event.id}>
                      <div className="portal-banner">
                        <img src={imageSrc(event)} alt="" />
                        <strong>
                          {meta.categories.find((c) => c.id === event.categoryId)?.name}
                        </strong>
                        <time dateTime={event.date}>
                          <CalendarBlank size={16} />
                          {new Intl.DateTimeFormat('es-MX', {
                            day: 'numeric',
                            month: 'short',
                            year: 'numeric',
                          }).format(new Date(event.date + 'T12:00:00'))}
                        </time>
                      </div>
                      <div className="portal-copy">
                        <span className={'status status-' + event.status}>
                          {statusLabel[event.status] || event.status}
                        </span>
                        <h3>{event.title}</h3>
                        <p>{event.description}</p>
                        <p className="portal-fact">
                          <Clock size={18} />
                          {event.startTime.slice(0, 5)} – {event.endTime.slice(0, 5)} h
                        </p>
                        <p className="portal-fact">
                          <MapPin size={18} />
                          {meta.spaces.find((s) => s.id === event.spaceId)?.name}
                        </p>
                      </div>
                      {manager && (profile.rol_id === 3 || event.organizerId === uid) && (
                        <div className="portal-actions">
                          <button
                            className="button secondary"
                            disabled={busy}
                            onClick={() => setAttendanceEvent(event)}
                          >
                            Asistencia
                          </button>
                          {!['CANCELADA', 'FINALIZADA'].includes(event.status) && (
                            <>
                              <button
                                className="button secondary"
                                disabled={busy}
                                onClick={() => setForm(event)}
                              >
                                Editar
                              </button>
                              {event.status === 'BORRADOR' && (
                                <button
                                  className="button primary"
                                  disabled={busy}
                                  onClick={() =>
                                    run(() =>
                                      mutate(
                                        db
                                          .from('actividades')
                                          .update({ estado: 'PUBLICADA' })
                                          .eq('id', event.id),
                                      ),
                                    )
                                  }
                                >
                                  Publicar
                                </button>
                              )}
                              <button
                                className="button secondary"
                                disabled={busy}
                                onClick={() => {
                                  const draft = event.status === 'BORRADOR';
                                  if (
                                    window.confirm(
                                      (draft ? '¿Eliminar el borrador ' : '¿Cancelar el evento ') +
                                        event.title +
                                        '?',
                                    )
                                  )
                                    run(() =>
                                      mutate(
                                        (draft
                                          ? db.from('actividades').delete()
                                          : db.from('actividades').update({ estado: 'CANCELADA' })
                                        ).eq('id', event.id),
                                      ),
                                    );
                                }}
                              >
                                {event.status === 'BORRADOR'
                                  ? 'Eliminar borrador'
                                  : 'Cancelar evento'}
                              </button>
                            </>
                          )}
                        </div>
                      )}
                    </article>
                  ))}
                </div>
              </section>
            )}
            {!!notices.length && (
              <section>
                <h2>Avisos</h2>
                {notices.map((n) => (
                  <p key={n.id}>{n.mensaje}</p>
                ))}
              </section>
            )}
            {!form && <p role="status">{message}</p>}
          </>
        )}
      </div>
      {attendanceEvent && (
        <AttendanceModal
          key={attendanceEvent.id}
          Modal={Modal}
          event={attendanceEvent}
          onClose={() => setAttendanceEvent(null)}
          loadParticipants={loadParticipants}
          saveAttendance={saveAttendance}
        />
      )}
      <footer className="portal-footer">Instituto Tecnológico de Morelia · SIM</footer>
    </main>
  );
}
