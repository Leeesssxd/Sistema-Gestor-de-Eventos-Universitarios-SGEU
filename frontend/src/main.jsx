import EventosSupabase from './EventosSupabase.jsx';
import React, { useEffect, useMemo, useState } from 'react';
import { createRoot } from 'react-dom/client';
import * as Dialog from '@radix-ui/react-dialog';
import {
  ArrowUpRight,
  ArrowRight,
  ArrowLeft,
  Bell,
  CalendarBlank,
  CalendarDots,
  CaretLeft,
  CaretRight,
  Check,
  CheckCircle,
  Clock,
  DownloadSimple,
  FunnelSimple,
  GraduationCap,
  House,
  List,
  MapPin,
  MagnifyingGlass,
  Plus,
  SignOut,
  SquaresFour,
  Ticket,
  Users,
  X,
  GearSix,
  PencilSimple,
  ShieldCheck,
  BookOpen,
  Buildings,
  Sparkle,
  Circle,
  ChartBar,
  ClipboardText,
  WarningCircle,
  UserCircle,
  EnvelopeSimple,
  ChatCircle,
  Headset,
  GameController,
  Certificate,
  Coins,
  Key,
  User,
  PersonSimpleRun,
  Student,
  ChartBar as ReportIcon,
  Medal,
  Heart,
  CreditCard,
  Archive,
  Suitcase,
  Handshake,
  FileText,
  Sun,
  Bus,
} from '@phosphor-icons/react';
import '@fontsource/dm-sans/400.css';
import '@fontsource/dm-sans/500.css';
import '@fontsource/dm-sans/600.css';
import '@fontsource/dm-sans/700.css';
import { api, portalConnected, setCsrf } from './services/portal-api';
import './styles/app.css';
import './styles/sim.css';

const roles = {
  ESTUDIANTE: 'Estudiante',
  PERSONAL_AUTORIZADO: 'Personal autorizado',
  ADMINISTRADOR: 'Administrador',
};
const dateOnly = () =>
  new Intl.DateTimeFormat('en-CA', { timeZone: 'America/Mexico_City' }).format(new Date());
const asDate = (value) => new Date(`${value}T12:00:00`);
const fmt = (date, opts = { day: 'numeric', month: 'long' }) =>
  new Intl.DateTimeFormat('es-MX', opts).format(asDate(date));
const shortTime = (t) => t?.slice(0, 5);
const tomorrow = () => {
  const day = asDate(dateOnly());
  day.setDate(day.getDate() + 1);
  return [
    day.getFullYear(),
    String(day.getMonth() + 1).padStart(2, '0'),
    String(day.getDate()).padStart(2, '0'),
  ].join('-');
};
const activeRegistration = (event) => event.registration?.status === 'ACTIVA';
const statusLabel = {
  PUBLICADA: 'Publicada',
  BORRADOR: 'Borrador',
  CANCELADA: 'Cancelada',
  FINALIZADA: 'Finalizada',
};
const imageSrc = (event) =>
  `/images/${['tech', 'talk', 'culture', 'sport'].includes(event.image) ? event.image : 'tech'}.svg`;
const eventIsPast = (event) =>
  `${event.date}T${event.endTime}` <
  new Date().toLocaleString('sv-SE', { timeZone: 'America/Mexico_City' }).replace(' ', 'T');

function Modal({ open, onClose, title, children, className = '' }) {
  return (
    <Dialog.Root open={open} onOpenChange={(value) => !value && onClose()}>
      <Dialog.Portal>
        <Dialog.Overlay className="modal-overlay" />
        <Dialog.Content className={`modal ${className}`} aria-describedby={undefined}>
          <Dialog.Title className="sr-only">{title}</Dialog.Title>
          <Dialog.Close className="icon-button modal-close" aria-label="Cerrar ventana">
            <X size={20} />
          </Dialog.Close>
          {children}
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  );
}

function App() {
  const [session, setSession] = useState(null),
    [ready, setReady] = useState(false);
  const [page, setPage] = useState(location.hash.slice(1) || 'sim');
  const [events, setEvents] = useState([]),
    [meta, setMeta] = useState({ categories: [], spaces: [] }),
    [notes, setNotes] = useState([]);
  const [toast, setToast] = useState(null),
    [busy, setBusy] = useState(false),
    [loading, setLoading] = useState(false);
  const [mobileMenu, setMobileMenu] = useState(false),
    [selected, setSelected] = useState(null),
    [ticket, setTicket] = useState(null);
  const [form, setForm] = useState(null),
    [participants, setParticipants] = useState(null);
  const [search, setSearch] = useState(''),
    [category, setCategory] = useState('all'),
    [tab, setTab] = useState('available'),
    [sort, setSort] = useState('date'),
    [space, setSpace] = useState('all'),
    [date, setDate] = useState('');
  const [filters, setFilters] = useState(false),
    [calendarMonth, setCalendarMonth] = useState(dateOnly().slice(0, 7)),
    [calendarDay, setCalendarDay] = useState(null);
  const [confirmAction, setConfirmAction] = useState(null),
    [audit, setAudit] = useState([]),
    [users, setUsers] = useState([]);
  const notify = (message, type = 'success') => setToast({ message, type });
  const navigate = (target) => {
    location.hash = target;
    setPage(target);
    setMobileMenu(false);
    window.scrollTo({ top: 0, behavior: 'instant' });
  };
  const refresh = async () => {
    const [nextEvents, nextMeta, nextNotes] = await Promise.all([
      api('/events'),
      api('/bootstrap'),
      api('/notifications'),
    ]);
    setEvents(nextEvents);
    setMeta(nextMeta);
    setNotes(nextNotes);
  };
  useEffect(() => {
    api('/session')
      .then((data) => {
        setCsrf(data.csrfToken);
        setSession(data.user);
        return refresh();
      })
      .catch((error) => {
        if (error.status !== 401)
          notify('No se pudo conectar al servidor. Intenta recargar.', 'error');
      })
      .finally(() => setReady(true));
  }, []);
  useEffect(() => {
    const expired = () => {
      setSession(null);
      setCsrf('');
      setSelected(null);
      setTicket(null);
      setForm(null);
      setParticipants(null);
      setConfirmAction(null);
      notify('Tu sesión terminó. Vuelve a entrar al SIM demo.', 'error');
    };
    window.addEventListener('sgeu-session-expired', expired);
    return () => window.removeEventListener('sgeu-session-expired', expired);
  }, []);
  useEffect(() => {
    const changed = () => setPage(location.hash.slice(1) || 'sim');
    window.addEventListener('hashchange', changed);
    return () => window.removeEventListener('hashchange', changed);
  }, []);
  useEffect(() => {
    if (!toast) return;
    const timer = setTimeout(() => setToast(null), 5000);
    return () => clearTimeout(timer);
  }, [toast]);
  useEffect(() => {
    if (!session || !['gestion', 'admin'].includes(page)) return;
    setLoading(true);
    Promise.all([api('/audit'), ...(session.role === 'ADMINISTRADOR' ? [api('/users')] : [])])
      .then(([a, u]) => {
        setAudit(a);
        if (u) setUsers(u);
      })
      .catch((e) => notify(e.message, 'error'))
      .finally(() => setLoading(false));
  }, [page, session, events]);
  const act = async (fn, message) => {
    setBusy(true);
    try {
      const result = await fn();
      await refresh();
      if (message) notify(message);
      return result;
    } catch (e) {
      notify(e.message, 'error');
      return null;
    } finally {
      setBusy(false);
    }
  };
  const startSession = async (role = 'ESTUDIANTE', credentials) => {
    setBusy(true);
    try {
      const data = await api('/demo/session', { method: 'POST', body: { role, ...credentials } });
      setCsrf(data.csrfToken);
      setSession(data.user);
      await refresh();
      navigate('sim');
      notify(`Sesión de ${roles[data.user.role].toLowerCase()} iniciada`);
    } catch (e) {
      notify(e.message, 'error');
    } finally {
      setBusy(false);
    }
  };
  const endSession = async () => {
    setBusy(true);
    try {
      await api('/logout', { method: 'POST' });
      setSession(null);
      setCsrf('');
      setEvents([]);
      setNotes([]);
      navigate('sim');
      notify('Sesión cerrada');
    } catch (e) {
      notify(e.message, 'error');
    } finally {
      setBusy(false);
    }
  };
  const staff = session && session.role !== 'ESTUDIANTE';
  const published = events.filter((e) => e.status === 'PUBLICADA' && !eventIsPast(e));
  const registrations = events.filter(activeRegistration);
  const unread = notes.filter((n) => !n.read).length;

  const filtered = useMemo(
    () =>
      events
        .filter((event) => {
          if (page === 'mis-eventos' && !activeRegistration(event)) return false;
          if (
            page !== 'mis-eventos' &&
            tab === 'available' &&
            (event.status !== 'PUBLICADA' || eventIsPast(event))
          )
            return false;
          if (
            page !== 'mis-eventos' &&
            tab === 'past' &&
            !eventIsPast(event) &&
            event.status !== 'FINALIZADA'
          )
            return false;
          if (
            page !== 'mis-eventos' &&
            tab === 'ongoing' &&
            !(event.date === dateOnly() && event.status === 'PUBLICADA' && !eventIsPast(event))
          )
            return false;
          return (
            (category === 'all' || String(event.categoryId) === category) &&
            (space === 'all' || String(event.spaceId) === space) &&
            (!date || event.date === date) &&
            `${event.title} ${event.description} ${event.category} ${event.organizer}`
              .toLowerCase()
              .includes(search.toLowerCase())
          );
        })
        .sort((a, b) =>
          sort === 'title'
            ? a.title.localeCompare(b.title)
            : `${a.date}${a.startTime}`.localeCompare(`${b.date}${b.startTime}`),
        ),
    [events, page, tab, category, space, date, search, sort],
  );
  const resetFilters = () => {
    setSearch('');
    setCategory('all');
    setSpace('all');
    setDate('');
    setTab('available');
  };
  const openEvent = (event) => setSelected(event);
  const liveSelected = selected && (events.find((e) => e.id === selected.id) || selected);
  const register = async (event) => {
    const result = await act(
      () => api(`/events/${event.id}/register`, { method: 'POST' }),
      'Inscripción confirmada. Consulta tu ficha en Mis eventos.',
    );
    if (result) setSelected(null);
  };
  const getTicket = async (event) => {
    try {
      setTicket(await api(`/registrations/${event.registration.id}/ticket`));
    } catch (e) {
      notify(e.message, 'error');
    }
  };
  const openParticipants = async (event) => {
    try {
      setParticipants({ event, rows: await api(`/events/${event.id}/participants`) });
    } catch (e) {
      notify(e.message, 'error');
    }
  };
  const navItems = [
    ['eventos', 'Eventos disponibles', SquaresFour],
    ['mis-eventos', 'Mis eventos', Ticket],
    ['calendario', 'Calendario', CalendarBlank],
    ['avisos', 'Avisos', Bell],
    ...(staff ? [['gestion', 'Gestionar eventos', ClipboardText]] : []),
    ...(session?.role === 'ADMINISTRADOR' ? [['admin', 'Administración', ShieldCheck]] : []),
  ];

  if (!ready)
    return (
      <div className="loading-screen">
        <div className="brand-mark">
          S<span>·</span>
        </div>
        <p>Cargando…</p>
      </div>
    );
  return (
    <>
      {!session ? (
        <Welcome busy={busy} onStart={startSession} />
      ) : page === 'sim' ? (
        <SimPortal
          user={session}
          busy={busy}
          onNavigate={navigate}
          onRole={startSession}
          onLogout={endSession}
          upcoming={published.length}
        />
      ) : (
        <div className="app-shell">
          <SimHeader
            user={session}
            onMenu={() => setMobileMenu(true)}
            onHome={() => navigate('sim')}
            onNotices={() => navigate('avisos')}
            onLogout={endSession}
          />
          <SimDrawer
            open={mobileMenu}
            onClose={() => setMobileMenu(false)}
            page={page}
            items={navItems}
            onNavigate={navigate}
            onLogout={endSession}
          />
          <div className="main-shell">
            <div className="module-bar">
              <CalendarDots size={23} weight="fill" />
              <strong>Eventos universitarios</strong>
              <span>SGEU</span>
            </div>
            <div className="module-breadcrumb">
              <button onClick={() => navigate('sim')} aria-label="Inicio">
                <House size={19} weight="fill" />
              </button>
              <CaretRight size={17} />
              <span>{navItems.find((n) => n[0] === page)?.[1] || 'Eventos'}</span>
            </div>
            <nav className="module-tabs" aria-label="Secciones de eventos">
              {navItems.map(([key, label, Icon]) => (
                <button
                  key={key}
                  className={page === key ? 'active' : ''}
                  onClick={() => navigate(key)}
                >
                  <Icon size={19} />
                  {label}
                  {key === 'avisos' && unread > 0 && <b>{unread}</b>}
                </button>
              ))}
            </nav>
            <main className="main-content">
              {['eventos', 'mis-eventos'].includes(page) && (
                <>
                  <div className="page-heading">
                    <div>
                      <h1>{page === 'mis-eventos' ? 'Mis eventos' : 'Eventos disponibles'}</h1>
                    </div>
                    <button
                      className="button secondary calendar-shortcut"
                      onClick={() => navigate('calendario')}
                    >
                      <CalendarBlank size={19} />
                      Calendario
                    </button>
                  </div>
                  <div className="catalog-heading">
                    <h2>
                      {page === 'mis-eventos' ? 'Inscripciones' : 'Actividades'}
                      <span>
                        {page === 'mis-eventos' ? registrations.length : published.length}
                      </span>
                    </h2>
                    {page === 'eventos' && (
                      <div className="view-tabs" aria-label="Estado de eventos">
                        {[
                          ['available', 'Disponibles'],
                          ['ongoing', 'Hoy'],
                          ['past', 'Pasados'],
                        ].map(([k, v]) => (
                          <button
                            key={k}
                            className={tab === k ? 'selected' : ''}
                            onClick={() => setTab(k)}
                          >
                            {v}
                          </button>
                        ))}
                      </div>
                    )}
                  </div>
                  <div className="catalog-toolbar">
                    <div className="search-field">
                      <MagnifyingGlass size={20} />
                      <input
                        aria-label="Buscar eventos"
                        placeholder="Buscar evento…"
                        value={search}
                        onChange={(e) => setSearch(e.target.value)}
                      />
                      {search && (
                        <button
                          className="icon-button"
                          onClick={() => setSearch('')}
                          aria-label="Limpiar búsqueda"
                        >
                          <X size={16} />
                        </button>
                      )}
                    </div>
                    <button
                      className={`button secondary ${filters ? 'filter-active' : ''}`}
                      onClick={() => setFilters(!filters)}
                      aria-expanded={filters}
                    >
                      <FunnelSimple size={18} />
                      Filtros{(space !== 'all' || date) && <span className="filter-dot" />}
                    </button>
                    <label className="sort-control">
                      <span>Ordenar:</span>
                      <select
                        aria-label="Ordenar eventos"
                        value={sort}
                        onChange={(e) => setSort(e.target.value)}
                      >
                        <option value="date">Más próximos</option>
                        <option value="title">Nombre A–Z</option>
                      </select>
                    </label>
                  </div>
                  {filters && (
                    <div className="expanded-filters">
                      <label>
                        Espacio
                        <select value={space} onChange={(e) => setSpace(e.target.value)}>
                          <option value="all">Todos los espacios</option>
                          {meta.spaces.map((s) => (
                            <option key={s.id} value={s.id}>
                              {s.name}
                            </option>
                          ))}
                        </select>
                      </label>
                      <label>
                        Fecha
                        <input type="date" value={date} onChange={(e) => setDate(e.target.value)} />
                      </label>
                      <button className="text-button" onClick={resetFilters}>
                        Limpiar filtros
                      </button>
                    </div>
                  )}
                  <div className="category-pills" aria-label="Categorías">
                    <button
                      className={category === 'all' ? 'selected' : ''}
                      onClick={() => setCategory('all')}
                    >
                      <SquaresFour size={16} />
                      Todos
                    </button>
                    {meta.categories
                      .filter((c) => c.active !== false && c.active !== 0)
                      .map((c) => (
                        <button
                          key={c.id}
                          className={category === String(c.id) ? 'selected' : ''}
                          onClick={() => setCategory(String(c.id))}
                        >
                          {c.name}
                        </button>
                      ))}
                  </div>
                  <div className="results-line">
                    <span>
                      {filtered.length} {filtered.length === 1 ? 'evento' : 'eventos'}
                    </span>
                    <span>
                      <span className="live-dot" />
                      Sesión activa
                    </span>
                  </div>
                  {filtered.length ? (
                    <div className="event-grid">
                      {filtered.map((event) => (
                        <EventCard
                          key={event.id}
                          event={event}
                          onOpen={openEvent}
                          onTicket={getTicket}
                        />
                      ))}
                    </div>
                  ) : (
                    <Empty
                      icon={MagnifyingGlass}
                      title={
                        page === 'mis-eventos'
                          ? 'No tienes inscripciones activas'
                          : 'No se encontraron eventos'
                      }
                      text={
                        page === 'mis-eventos'
                          ? 'Consulta los eventos disponibles para inscribirte.'
                          : 'Prueba con otra categoría, búsqueda o fecha.'
                      }
                      action={() => {
                        resetFilters();
                        navigate('eventos');
                      }}
                      actionText="Explorar eventos"
                    />
                  )}
                </>
              )}
              {page === 'calendario' && (
                <>
                  <PageHeading
                    eyebrow="EVENTOS UNIVERSITARIOS"
                    title="Calendario de eventos"
                    text="Consulta las actividades por fecha."
                  />
                  <Calendar
                    events={events.filter((e) => e.status === 'PUBLICADA' || activeRegistration(e))}
                    month={calendarMonth}
                    setMonth={setCalendarMonth}
                    day={calendarDay}
                    setDay={setCalendarDay}
                    onOpen={openEvent}
                  />
                </>
              )}
              {page === 'avisos' && (
                <>
                  <PageHeading
                    eyebrow=""
                    title="Avisos"
                    text="Confirmaciones, cambios de horario y novedades de tus eventos."
                  />
                  {unread > 0 && (
                    <button
                      className="button secondary"
                      disabled={busy}
                      onClick={() =>
                        act(
                          () => api('/notifications/read', { method: 'POST' }),
                          'Avisos marcados como leídos',
                        )
                      }
                    >
                      <CheckCircle size={19} />
                      Marcar todos como leídos
                    </button>
                  )}
                  <div className="notification-list">
                    {notes.map((n) => (
                      <article
                        key={n.id}
                        className={`notification-card ${!n.read ? 'unread' : ''}`}
                      >
                        <div className="notification-icon">
                          <Bell size={22} />
                        </div>
                        <div>
                          <h3>
                            {n.title}
                            {!n.read && <span className="live-dot" />}
                          </h3>
                          <p>{n.message}</p>
                          <span>
                            {new Intl.DateTimeFormat('es-MX', {
                              dateStyle: 'medium',
                              timeStyle: 'short',
                              timeZone: 'America/Mexico_City',
                            }).format(new Date(n.createdAt))}
                          </span>
                        </div>
                        {events.find((e) => e.id === n.eventId) && (
                          <button
                            className="icon-button"
                            onClick={() => openEvent(events.find((e) => e.id === n.eventId))}
                            aria-label="Ver evento del aviso"
                          >
                            <ArrowUpRight size={21} />
                          </button>
                        )}
                      </article>
                    ))}
                  </div>
                  {!notes.length && (
                    <Empty
                      icon={Bell}
                      title="Todo está al día"
                      text="Tus confirmaciones y cambios de eventos aparecerán aquí."
                    />
                  )}
                </>
              )}
              {page === 'gestion' && staff && (
                <>
                  <div className="page-heading">
                    <PageHeading
                      eyebrow="ESPACIO DEL ORGANIZADOR"
                      title="Gestión de eventos"
                      text="Publica actividades, administra cupos y registra asistencia."
                    />
                    <button className="button primary" onClick={() => setForm({})}>
                      <Plus size={19} />
                      Crear evento
                    </button>
                  </div>
                  <div className="stat-strip">
                    <Stat
                      value={events.filter((e) => e.status === 'PUBLICADA').length}
                      label="Eventos publicados"
                      icon={CalendarDots}
                    />
                    <Stat
                      value={
                        events.some((e) => e.registered == null)
                          ? '—'
                          : events.reduce((n, e) => n + e.registered, 0)
                      }
                      label="Inscripciones activas"
                      icon={Users}
                    />
                    <Stat
                      value={events.filter((e) => e.status === 'BORRADOR').length}
                      label="Borradores"
                      icon={PencilSimple}
                    />
                  </div>
                  <div className="management-list">
                    {events
                      .filter(
                        (e) => session.role === 'ADMINISTRADOR' || e.organizerId === session.id,
                      )
                      .map((event) => (
                        <div className="management-card" key={event.id}>
                          <img src={imageSrc(event)} alt="" />
                          <div className="management-copy">
                            <span className={`status status-${event.status}`}>
                              {statusLabel[event.status]}
                            </span>
                            <h3>{event.title}</h3>
                            <p>
                              {fmt(event.date)} ·{' '}
                              {event.registered == null
                                ? `Aforo: ${event.capacity}`
                                : `${event.registered}/${event.capacity} lugares`}
                            </p>
                          </div>
                          <div className="management-actions">
                            <button
                              className="button secondary"
                              onClick={() => openParticipants(event)}
                            >
                              <Users size={18} />
                              Asistencia
                            </button>
                            <button
                              className="icon-button"
                              onClick={() => setForm(event)}
                              aria-label={`Editar ${event.title}`}
                            >
                              <PencilSimple size={19} />
                            </button>
                            {event.status === 'BORRADOR' && (
                              <button
                                className="button primary"
                                disabled={busy}
                                onClick={() =>
                                  act(
                                    () => api(`/events/${event.id}/publish`, { method: 'POST' }),
                                    'Evento publicado',
                                  )
                                }
                              >
                                Publicar
                              </button>
                            )}
                            {!['CANCELADA', 'FINALIZADA'].includes(event.status) && (
                              <button
                                className="text-button danger"
                                onClick={() =>
                                  setConfirmAction({
                                    title: '¿Cancelar este evento?',
                                    text: 'Las personas inscritas recibirán un aviso. El evento quedará en el historial.',
                                    run: () =>
                                      act(
                                        () => api(`/events/${event.id}/cancel`, { method: 'POST' }),
                                        'Evento cancelado',
                                      ),
                                    label: 'Cancelar evento',
                                  })
                                }
                              >
                                Cancelar
                              </button>
                            )}
                          </div>
                        </div>
                      ))}
                  </div>
                  <Audit rows={audit} loading={loading} />
                </>
              )}
              {page === 'admin' && session.role === 'ADMINISTRADOR' && (
                <>
                  <PageHeading
                    eyebrow="ADMINISTRACIÓN DEL MÓDULO"
                    title="Administración"
                    text="Gestiona permisos, categorías y consulta la trazabilidad del módulo."
                  />
                  <Admin
                    users={users}
                    meta={meta}
                    busy={busy}
                    onChange={(id, body) =>
                      act(
                        () => api(`/users/${id}`, { method: 'PATCH', body }),
                        'Usuario actualizado',
                      )
                    }
                    onCategory={(body) =>
                      act(() => api('/categories', { method: 'POST', body }), 'Categoría creada')
                    }
                    onToggleCategory={(c) =>
                      act(
                        () =>
                          api(`/categories/${c.id}`, {
                            method: 'PATCH',
                            body: { active: !c.active },
                          }),
                        'Categoría actualizada',
                      )
                    }
                  />
                  <Audit rows={audit} loading={loading} />
                </>
              )}
              {!['eventos', 'mis-eventos', 'calendario', 'avisos', 'gestion', 'admin'].includes(
                page,
              ) && (
                <Empty
                  icon={House}
                  title="Sección no disponible"
                  text="Esta sección no está disponible."
                  action={() => navigate('eventos')}
                  actionText="Ir a eventos"
                />
              )}
            </main>
            <footer className="footer">
              <span>SGEU · Eventos universitarios</span>
              <span>
                TecNM / Instituto Tecnológico de Morelia <span className="footer-year">© 2026</span>
              </span>
            </footer>
          </div>
        </div>
      )}
      <Modal
        open={!!liveSelected}
        onClose={() => setSelected(null)}
        title={liveSelected?.title || 'Detalle del evento'}
        className="event-modal"
      >
        {liveSelected && (
          <>
            <div className="detail-art">
              <CalendarDots size={30} />
              <span>{liveSelected.category}</span>
            </div>
            <div className="detail-body">
              <div className="eyebrow">DETALLE DEL EVENTO</div>
              <h2>{liveSelected.title}</h2>
              <p className="organized">
                Organiza <strong>{liveSelected.organizer}</strong>
              </p>
              <div className="detail-facts">
                <Fact icon={CalendarBlank} label="FECHA" value={fmt(liveSelected.date)} />
                <Fact
                  icon={Clock}
                  label="HORARIO"
                  value={`${shortTime(liveSelected.startTime)} — ${shortTime(liveSelected.endTime)} h`}
                />
                <Fact icon={MapPin} label="LUGAR" value={liveSelected.location} />
                <Fact
                  icon={Users}
                  label="DIRIGIDO A"
                  value={liveSelected.audience || 'Comunidad estudiantil'}
                />
              </div>
              <h3>Descripción</h3>
              <p className="description">{liveSelected.description}</p>
              {liveSelected.speaker && (
                <p className="speaker">
                  Con <strong>{liveSelected.speaker}</strong>
                </p>
              )}
              <div className="capacity-line">
                <span>
                  {liveSelected.requiresRegistration
                    ? liveSelected.registered == null
                      ? `Aforo máximo: ${liveSelected.capacity}`
                      : `${Math.max(0, liveSelected.capacity - liveSelected.registered)} lugares disponibles`
                    : 'Entrada libre'}
                </span>
                {liveSelected.requiresRegistration && liveSelected.registered != null && (
                  <span>
                    {liveSelected.registered} / {liveSelected.capacity}
                  </span>
                )}
              </div>
              <div className="capacity-track">
                <div
                  style={{
                    width: `${Math.min(100, ((liveSelected.registered ?? 0) / liveSelected.capacity) * 100)}%`,
                  }}
                />
              </div>
            </div>
            <div className="detail-footer">
              {liveSelected.status === 'CANCELADA' ? (
                <div className="notice warning">Este evento fue cancelado por su organizador.</div>
              ) : activeRegistration(liveSelected) ? (
                <>
                  <div className="registered-message">
                    <CheckCircle size={22} weight="fill" />
                    <span>Tu lugar ya está reservado</span>
                  </div>
                  <div className="detail-buttons">
                    <button className="button primary" onClick={() => getTicket(liveSelected)}>
                      <Ticket size={18} />
                      Ver mi ficha
                    </button>
                    <button
                      className="text-button danger"
                      disabled={busy}
                      onClick={() =>
                        setConfirmAction({
                          title: '¿Liberar tu lugar?',
                          text: 'Tu inscripción se cancelará y otra persona podrá ocuparlo.',
                          run: () =>
                            act(
                              () =>
                                api(`/events/${liveSelected.id}/register`, { method: 'DELETE' }),
                              'Inscripción cancelada. Tu lugar se ha liberado.',
                            ),
                          label: 'Cancelar inscripción',
                        })
                      }
                    >
                      Cancelar inscripción
                    </button>
                  </div>
                </>
              ) : eventIsPast(liveSelected) || liveSelected.status === 'FINALIZADA' ? (
                <div className="notice">Este evento ya finalizó.</div>
              ) : !liveSelected.requiresRegistration ? (
                <div className="notice">
                  <CheckCircle size={20} />
                  Entrada libre. No necesitas inscribirte para asistir.
                </div>
              ) : session?.role === 'ESTUDIANTE' ? (
                liveSelected.registered == null ? (
                  <div className="notice">
                    El cupo del evento no está disponible en este momento.
                  </div>
                ) : liveSelected.registrationOpen === false ||
                  liveSelected.status !== 'PUBLICADA' ? (
                  <div className="notice">La inscripción para este evento está cerrada.</div>
                ) : (
                  <>
                    <span className="detail-reminder">Inscripción al evento</span>
                    <button
                      className="button primary"
                      disabled={busy || liveSelected.registered >= liveSelected.capacity}
                      onClick={() => register(liveSelected)}
                    >
                      {liveSelected.registered >= liveSelected.capacity
                        ? 'Cupo completo'
                        : 'Inscribirme'}
                      <ArrowRight size={18} />
                    </button>
                  </>
                )
              ) : (
                <div className="notice">
                  Las inscripciones están disponibles en el perfil de estudiante.
                </div>
              )}
            </div>
          </>
        )}
      </Modal>
      <Modal
        open={!!ticket}
        onClose={() => setTicket(null)}
        title="Mi ficha de inscripción"
        className="ticket-modal"
      >
        {ticket && <TicketView data={ticket} onDownload={() => downloadTicket(ticket)} />}
      </Modal>
      <Modal
        open={form !== null}
        onClose={() => setForm(null)}
        title={form?.id ? 'Editar evento' : 'Crear evento'}
        className="form-modal"
      >
        {form !== null && (
          <EventForm
            initial={form}
            meta={meta}
            busy={busy}
            onSubmit={async (body) => {
              const result = await act(
                () =>
                  api(form.id ? `/events/${form.id}` : '/events', {
                    method: form.id ? 'PUT' : 'POST',
                    body,
                  }),
                'Evento guardado',
              );
              if (result) setForm(null);
            }}
          />
        )}
      </Modal>
      <Modal
        open={!!participants}
        onClose={() => setParticipants(null)}
        title="Lista de participantes"
        className="participants-modal"
      >
        {participants && (
          <>
            <div className="eyebrow">CONTROL DE ASISTENCIA</div>
            <h2>{participants.event.title}</h2>
            <p className="muted">
              {participants.rows.filter((r) => r.status === 'ACTIVA').length} personas inscritas ·
              Marca su llegada al evento.
            </p>
            <button className="button secondary" onClick={() => downloadCsv(participants)}>
              <DownloadSimple size={18} />
              Exportar lista CSV
            </button>
            <div className="attendees">
              {participants.rows
                .filter((r) => r.status === 'ACTIVA')
                .map((row) => (
                  <div className="attendee" key={row.id}>
                    <div className="avatar">{row.name[0]}</div>
                    <div>
                      <strong>{row.name}</strong>
                      <span>
                        {row.control} · {row.folio}
                      </span>
                    </div>
                    <label className="attendance-check">
                      <input
                        type="checkbox"
                        checked={!!row.attended}
                        disabled={busy || !participants.event.requiresAttendance}
                        onChange={async (e) => {
                          const result = await act(
                            () =>
                              api(`/registrations/${row.id}/attendance`, {
                                method: 'POST',
                                body: { attended: e.target.checked },
                              }),
                            'Asistencia actualizada',
                          );
                          if (result) openParticipants(participants.event);
                        }}
                      />
                      Presente
                    </label>
                  </div>
                ))}
              {!participants.rows.filter((r) => r.status === 'ACTIVA').length && (
                <p className="muted">Aún no hay personas inscritas.</p>
              )}
            </div>
          </>
        )}
      </Modal>
      <Modal
        open={!!confirmAction}
        onClose={() => setConfirmAction(null)}
        title={confirmAction?.title || 'Confirmar'}
        className="confirm-modal"
      >
        {confirmAction && (
          <>
            <div className="confirm-icon">
              <WarningCircle size={30} />
            </div>
            <h2>{confirmAction.title}</h2>
            <p>{confirmAction.text}</p>
            <div className="confirm-buttons">
              <button className="button secondary" onClick={() => setConfirmAction(null)}>
                Volver
              </button>
              <button
                className="button danger-button"
                disabled={busy}
                onClick={async () => {
                  await confirmAction.run();
                  setConfirmAction(null);
                }}
              >
                {busy ? 'Procesando…' : confirmAction.label}
              </button>
            </div>
          </>
        )}
      </Modal>
      {toast && (
        <div className={`toast ${toast.type}`} role="status">
          {toast.type === 'error' ? <WarningCircle size={23} /> : <CheckCircle size={23} />}
          <span>{toast.message}</span>
          <button className="icon-button" onClick={() => setToast(null)} aria-label="Cerrar aviso">
            <X size={17} />
          </button>
        </div>
      )}
    </>
  );
}

function SimHeader({ user, onMenu, onHome, onNotices, onLogout }) {
  return (
    <header className="sim-header">
      <button className="sim-menu-button" onClick={onMenu} aria-label="Abrir menú">
        <List size={25} />
        <span>Menú</span>
      </button>
      <button className="sim-brand" onClick={onHome} aria-label="Inicio SIM">
        <img
          className="header-institutional-logos"
          src="/images/sim-logos.png"
          alt="Tecnológico Nacional de México · Instituto Tecnológico de Morelia"
        />
      </button>
      <div className="sim-header-actions">
        <span className="local-label">Demostración</span>
        <span className="header-service" title="Servicios de referencia">
          <Headset size={26} />
        </span>
        <span className="header-service purple" title="Servicios institucionales">
          <GraduationCap size={28} weight="fill" />
        </span>
        <button className="header-service" onClick={onNotices} aria-label="Avisos">
          <Bell size={27} weight="fill" />
        </button>
        <button
          className="header-profile"
          onClick={onLogout}
          title={user ? `${user.name} · Cerrar sesión` : 'SIM'}
          aria-label="Cerrar sesión"
        >
          <UserCircle size={45} weight="fill" />
        </button>
      </div>
    </header>
  );
}
function SimDrawer({ open, onClose, page, items, onNavigate, onLogout }) {
  const [query, setQuery] = useState('');
  useEffect(() => {
    if (open) setQuery('');
  }, [open]);
  const sections = [
    ['sim', 'Inicio', House],
    ['complementarias', 'Actividades Complementarias', PersonSimpleRun],
    ['academicos', 'Datos Académicos', Student],
    ['evaluaciones', 'Evaluaciones y Encuestas', ReportIcon],
    ['eventos', 'Eventos y diplomas', Medal],
    ['necesidades', 'Necesidades Especiales', Heart],
    ['pagos', 'Pagos', CreditCard],
    ['pendientes', 'Pendientes Inscripción', Archive],
    ['reinscripcion', 'Reinscripción', BookOpen],
    ['residencias', 'Residencias', Suitcase],
    ['servicio', 'Servicio Social', Handshake],
    ['solicitudes', 'Solicitudes', FileText],
    ['titulacion', 'Titulación', GraduationCap],
    ['verano', 'Verano', Sun],
  ];
  const isModule = page !== 'sim';
  return (
    <Dialog.Root open={open} onOpenChange={(v) => !v && onClose()}>
      <Dialog.Portal>
        <Dialog.Overlay className="drawer-overlay" />
        <Dialog.Content className="sim-drawer" aria-describedby={undefined}>
          <Dialog.Title className="sr-only">Menú del SIM</Dialog.Title>
          <div className="drawer-search">
            <input
              aria-label="Buscar menú"
              placeholder="Buscar menú"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
            />
            <Dialog.Close className="drawer-close" aria-label="Cerrar menú">
              <X size={29} />
            </Dialog.Close>
          </div>
          <nav aria-label="Menú del SIM">
            {sections
              .filter(([, label]) => label.toLowerCase().includes(query.toLowerCase()))
              .map(([key, label, Icon]) => {
                const enabled = ['sim', 'eventos'].includes(key);
                return (
                  <React.Fragment key={key}>
                    <button
                      disabled={!enabled}
                      title={!enabled ? 'Módulo de referencia' : ''}
                      className={page === key || (key === 'eventos' && isModule) ? 'active' : ''}
                      onClick={() => onNavigate(key)}
                    >
                      <Icon size={24} weight="fill" />
                      {label}
                    </button>
                    {key === 'eventos' && isModule && (
                      <div className="drawer-module-children">
                        {items
                          .filter(([k]) => k !== 'eventos')
                          .map(([k, l, I]) => (
                            <button
                              key={k}
                              className={page === k ? 'selected' : ''}
                              onClick={() => onNavigate(k)}
                            >
                              <I size={17} />
                              {l}
                            </button>
                          ))}
                      </div>
                    )}
                  </React.Fragment>
                );
              })}
          </nav>
          <button className="drawer-exit" onClick={onLogout}>
            <SignOut size={24} />
            Salir
          </button>
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  );
}
function Welcome({ busy, onStart, onLogin, message }) {
  const [role, setRole] = useState('ESTUDIANTE');
  const [username, setUsername] = useState(''),
    [password, setPassword] = useState('');
  const requiresEmail = Boolean(onLogin) || portalConnected;
  return (
    <div className={onLogin ? 'sim-login-page portal-login' : 'sim-login-page'}>
      <main className={onLogin ? 'sim-login-layout eventos-login-layout' : 'sim-login-layout'}>
        <section className="sim-login-main">
          <div className="login-institutional">
            <img className="login-flag" src="/images/sim-bandera.png" alt="SIM" />
            <img
              className="login-logos"
              src={onLogin ? '/images/portal-logos.png' : '/images/sim-logos.png'}
              alt="Tecnológico Nacional de México e Instituto Tecnológico de Morelia"
            />
          </div>
          <div className="login-blue-panel">
            <h2>{onLogin ? 'Gestión de Eventos' : 'Sistema Integral Modular (SIM)'}</h2>
            <p>
              {onLogin
                ? 'Instituto Tecnológico de Morelia'
                : 'Sistema realizado en colaboración con estudiantes del ITM'}
            </p>
          </div>
          <form
            className="sim-login-form"
            onSubmit={(e) => {
              e.preventDefault();
              if (onLogin) onLogin({ email: username.trim(), password });
              else onStart(role, { email: username.trim(), password });
            }}
          >
            <h1>{onLogin ? 'Iniciar sesión' : 'INICIAR SESIÓN'}</h1>
            {!onLogin && !portalConnected && (
              <>
                <a href="?modulo=eventos">Gestión de Eventos</a>
                <div
                  className="login-role-tabs"
                  role="tablist"
                  aria-label="Modo de inicio de sesión"
                >
                  {[
                    ['ESTUDIANTE', 'Estudiante'],
                    ['PERSONAL_AUTORIZADO', 'Personal autorizado'],
                    ['ADMINISTRADOR', 'Admin'],
                  ].map(([key, label]) => (
                    <button
                      key={key}
                      type="button"
                      role="tab"
                      aria-selected={role === key}
                      onClick={() => setRole(key)}
                      disabled={busy}
                    >
                      {label}
                    </button>
                  ))}
                </div>
              </>
            )}
            <label htmlFor="demo-username">
              <User size={21} weight="fill" />
              {requiresEmail ? 'Correo:' : 'Usuario:'}
            </label>
            <input
              id="demo-username"
              name={requiresEmail ? 'email' : 'demo-user'}
              type={requiresEmail ? 'email' : 'text'}
              required={requiresEmail}
              autoComplete={requiresEmail ? 'username' : 'off'}
              placeholder={requiresEmail ? 'Correo electrónico' : 'Ejemplo: 26120000'}
              value={username}
              onChange={(e) => setUsername(e.target.value)}
            />
            <label htmlFor="demo-password">
              <Key size={21} weight="fill" />
              Contraseña:
            </label>
            <input
              id="demo-password"
              name="demo-password"
              type="password"
              required={requiresEmail}
              autoComplete={requiresEmail ? 'current-password' : 'off'}
              placeholder="Contraseña"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
            />
            <button className="login-submit" disabled={busy} type="submit">
              <SignOut size={23} />
              {busy ? 'Iniciando sesión…' : 'Iniciar sesión'}
            </button>
            {onLogin ? (
              <p role="status">{message}</p>
            ) : portalConnected ? (
              <small>Usa tu cuenta de demostración del SGEU.</small>
            ) : (
              <small>
                Demostración local. Acepta cualquier usuario y contraseña; no uses tus credenciales
                institucionales.
              </small>
            )}
          </form>
        </section>
        {!onLogin && (
          <aside className="login-register">
            <h2>REGISTRO</h2>
            <div className="registration-options">
              <h3>
                <User size={26} weight="fill" />
                Aspirantes
              </h3>
              <button disabled>
                3ra Nuevo Ingreso Enero
                <br />
                2027
              </button>
              <h3 className="transit-label">
                <Bus size={26} weight="fill" />
                Tránsito Estudiantil
              </h3>
              <button className="transit-option" disabled>
                Registro Externos
                <br />
                Tránsito Estudiantil
                <br />
                Enero Junio 2027
              </button>
            </div>
          </aside>
        )}
      </main>
      <footer className="login-footer">
        © 2026 | Instituto Tecnológico de Morelia | Créditos SIM{' '}
        <span>{onLogin ? '· Gestión de Eventos' : '· Demostración SGEU'}</span>
      </footer>
    </div>
  );
}
function SimPortal({ user, busy, onNavigate, onRole, onLogout, upcoming }) {
  const [menu, setMenu] = useState(false);
  const items = [
    ['eventos', 'Eventos universitarios', CalendarDots],
    ['mis-eventos', 'Mis eventos', Ticket],
    ['calendario', 'Calendario', CalendarBlank],
    ...(user.role !== 'ESTUDIANTE' ? [['gestion', 'Gestión de eventos', ClipboardText]] : []),
    ...(user.role === 'ADMINISTRADOR' ? [['admin', 'Administración', ShieldCheck]] : []),
  ];
  const services = [
    [ChatCircle, 'Mensajes', 'purple'],
    [EnvelopeSimple, 'Buzón', 'blue'],
    [GraduationCap, 'Académicos', 'violet'],
    [BookOpen, 'Pony CV', 'navy'],
    [Certificate, 'Titulación', 'lime'],
    [GameController, 'Didácticas', 'orange'],
    [Bell, 'Anuncios', 'orange'],
    [Ticket, 'Eventos', 'purple', 'eventos'],
    [Coins, 'Créditos complementarios', 'green'],
  ];
  return (
    <div className="sim-page">
      <SimHeader
        user={user}
        onMenu={() => setMenu(true)}
        onHome={() => onNavigate('sim')}
        onNotices={() => onNavigate('avisos')}
        onLogout={onLogout}
      />
      <SimDrawer
        open={menu}
        onClose={() => setMenu(false)}
        page="sim"
        items={items}
        onNavigate={(target) => {
          setMenu(false);
          onNavigate(target);
        }}
        onLogout={onLogout}
      />
      <main className="sim-main">
        <div className="sim-dashboard">
          <section className="sim-profile">
            <span className="profile-ribbon">Activo</span>
            <UserCircle className="profile-symbol" size={150} weight="fill" />
            <h2>{user.name.toUpperCase()}</h2>
            <span className="control-number">{user.control || 'PERSONAL ITM'}</span>
            <div className="profile-role">{roles[user.role]}</div>
            <div className="profile-data">
              <GraduationCap size={24} />
              <span>Instituto Tecnológico de Morelia</span>
            </div>
          </section>
          <section className="sim-service-grid" aria-label="Servicios SIM">
            {services.map(([Icon, label, color, target]) => (
              <button
                key={label}
                disabled={!target}
                className={`sim-service-tile ${color}`}
                onClick={() => target && onNavigate(target)}
              >
                <span className="service-icon">
                  <Icon size={34} weight="fill" />
                  {target === 'eventos' && <b>{upcoming}</b>}
                </span>
                <span>{label}</span>
              </button>
            ))}
          </section>
        </div>
        <section className="sim-events-summary">
          <div className="summary-heading">
            <h2>
              <CalendarBlank size={23} />
              Eventos universitarios
            </h2>
            <button className="button secondary" onClick={() => onNavigate('calendario')}>
              <CalendarBlank size={18} />
              Calendario
            </button>
          </div>
          <p>{upcoming} eventos disponibles</p>
          <button className="button primary" onClick={() => onNavigate('eventos')}>
            Consultar eventos
            <ArrowRight size={18} />
          </button>
        </section>
        {!portalConnected && (
          <div className="demo-controls">
            <label>
              Perfil de demostración
              <select
                aria-label="Perfil de demostración"
                disabled={busy}
                value={user.role}
                onChange={(e) => onRole(e.target.value)}
              >
                {Object.entries(roles).map(([key, label]) => (
                  <option key={key} value={key}>
                    {label}
                  </option>
                ))}
              </select>
            </label>
          </div>
        )}
      </main>
      <footer className="sim-footer">© 2026 | Instituto Tecnológico de Morelia | SGEU</footer>
    </div>
  );
}
function PageHeading({ eyebrow, title, text }) {
  return (
    <div className="page-title">
      <div className="eyebrow">{eyebrow}</div>
      <h1>{title}</h1>
      <p>{text}</p>
    </div>
  );
}
function EventCard({ event, onOpen, onTicket }) {
  const free = event.registered == null ? null : Math.max(0, event.capacity - event.registered);
  const hasTicket = event.status !== 'CANCELADA' && activeRegistration(event);
  return (
    <article className="event-card">
      <button
        className="event-image-button"
        onClick={() => onOpen(event)}
        aria-label={`Ver ${event.title}`}
      >
        <CalendarDots className="event-category-icon" size={33} />
        <span className="event-category">{event.category}</span>
        <span className="date-badge">
          <strong>{fmt(event.date, { day: '2-digit' })}</strong>
          <span>{fmt(event.date, { month: 'short' }).replace('.', '').toUpperCase()}</span>
        </span>
        {hasTicket && (
          <span className="enrolled-badge">
            <Check size={14} weight="bold" />
            Inscrito
          </span>
        )}
      </button>
      <div className="event-card-body">
        <div className="event-organizer">{event.organizer}</div>
        <h3>
          <button onClick={() => onOpen(event)}>{event.title}</button>
        </h3>
        <div className="event-info">
          <span>
            <CalendarBlank size={16} />
            {fmt(event.date, { weekday: 'short', day: 'numeric', month: 'short' })} ·{' '}
            {shortTime(event.startTime)} h
          </span>
          <span>
            <MapPin size={16} />
            {event.location}
          </span>
        </div>
        <div className="event-card-footer">
          <span
            className={
              event.status === 'CANCELADA'
                ? 'seats-full'
                : free != null && free < 10
                  ? 'seats-low'
                  : ''
            }
          >
            <span className="seat-dot" />
            {event.status === 'CANCELADA'
              ? 'Cancelado'
              : eventIsPast(event)
                ? 'Finalizado'
                : !event.requiresRegistration
                  ? 'Entrada libre'
                  : free == null
                    ? `Aforo máximo: ${event.capacity}`
                    : free === 0
                      ? 'Cupo completo'
                      : `${free} lugares disponibles`}
          </span>
          <button
            className="card-link"
            onClick={() => (hasTicket ? onTicket(event) : onOpen(event))}
          >
            {hasTicket ? 'Mi ficha' : 'Ver evento'}
            <ArrowUpRight size={17} />
          </button>
        </div>
      </div>
    </article>
  );
}
function Empty({ icon: Icon, title, text, action, actionText }) {
  return (
    <div className="empty-state">
      <div>
        <Icon size={31} />
      </div>
      <h3>{title}</h3>
      <p>{text}</p>
      {action && (
        <button className="button primary" onClick={action}>
          {actionText}
          <ArrowRight size={18} />
        </button>
      )}
    </div>
  );
}
function Fact({ icon: Icon, label, value }) {
  return (
    <div className="fact">
      <div>
        <Icon size={22} />
      </div>
      <span>
        <small>{label}</small>
        <strong>{value}</strong>
      </span>
    </div>
  );
}
function Stat({ value, label, icon: Icon }) {
  return (
    <div className="stat">
      <Icon size={25} />
      <strong>{value}</strong>
      <span>{label}</span>
    </div>
  );
}
function Calendar({ events, month, setMonth, day, setDay, onOpen }) {
  const [y, m] = month.split('-').map(Number);
  const first = new Date(y, m - 1, 1),
    total = new Date(y, m, 0).getDate(),
    offset = (first.getDay() + 6) % 7;
  const move = (d) => {
    const next = new Date(y, m - 1 + d, 1);
    setMonth(`${next.getFullYear()}-${String(next.getMonth() + 1).padStart(2, '0')}`);
    setDay(null);
  };
  const displayed = events
    .filter((e) => e.date.startsWith(month) && (!day || e.date === day))
    .sort((a, b) => a.date.localeCompare(b.date));
  return (
    <div className="calendar-layout">
      <section className="calendar">
        <div className="calendar-top">
          <h2>
            {new Intl.DateTimeFormat('es-MX', { month: 'long', year: 'numeric' }).format(first)}
          </h2>
          <div>
            <button className="icon-button" onClick={() => move(-1)} aria-label="Mes anterior">
              <CaretLeft size={22} />
            </button>
            <button className="icon-button" onClick={() => move(1)} aria-label="Mes siguiente">
              <CaretRight size={22} />
            </button>
          </div>
        </div>
        <div className="calendar-grid">
          {['Lun', 'Mar', 'Mié', 'Jue', 'Vie', 'Sáb', 'Dom'].map((d) => (
            <span className="weekday" key={d}>
              {d}
            </span>
          ))}
          {Array.from({ length: offset }, (_, i) => (
            <span key={`blank-${i}`} className="calendar-blank" />
          ))}
          {Array.from({ length: total }, (_, i) => {
            const date = `${month}-${String(i + 1).padStart(2, '0')}`,
              count = events.filter((e) => e.date === date).length;
            return (
              <button
                key={i}
                className={`calendar-cell ${date === day ? 'selected' : ''} ${date === dateOnly() ? 'today' : ''}`}
                onClick={() => setDay(date === day ? null : date)}
                aria-label={`${i + 1}, ${count} eventos`}
              >
                <span>{i + 1}</span>
                {count > 0 && (
                  <span className="calendar-dot-row">
                    {Array.from({ length: Math.min(count, 3) }, (_, j) => (
                      <i key={j} />
                    ))}
                  </span>
                )}
              </button>
            );
          })}
        </div>
      </section>
      <section className="calendar-agenda">
        <h2>
          {day ? fmt(day) : 'Este mes'}
          <span>{displayed.length} eventos</span>
        </h2>
        {displayed.map((e) => (
          <button className="agenda-item" key={e.id} onClick={() => onOpen(e)}>
            <div className="agenda-date">
              <strong>{fmt(e.date, { day: '2-digit' })}</strong>
              <small>{fmt(e.date, { month: 'short' })}</small>
            </div>
            <div>
              <span>
                {shortTime(e.startTime)} h · {e.category}
              </span>
              <strong>{e.title}</strong>
              <p>{e.location}</p>
            </div>
            <ArrowUpRight size={20} />
          </button>
        ))}
        {!displayed.length && (
          <p className="muted">No hay actividades para esta fecha. Selecciona otro día o mes.</p>
        )}
      </section>
    </div>
  );
}
function EventForm({ initial, meta, busy, onSubmit }) {
  const [data, setData] = useState({
    title: '',
    description: '',
    categoryId: meta.categories[0]?.id || '',
    spaceId: meta.spaces[0]?.id || '',
    date: tomorrow(),
    startTime: '10:00',
    endTime: '12:00',
    capacity: Math.min(30, meta.spaces[0]?.capacity ?? 30),
    requiresRegistration: true,
    requiresAttendance: true,
    status: 'BORRADOR',
    speaker: '',
    audience: 'Comunidad estudiantil',
    image: 'tech',
    ...initial,
  });
  const field = (key, value) => setData((d) => ({ ...d, [key]: value }));
  const spaceCapacity = meta.spaces.find(
    (space) => String(space.id) === String(data.spaceId),
  )?.capacity;
  const changeSpace = (spaceId) => {
    const maxCapacity = meta.spaces.find((space) => String(space.id) === spaceId)?.capacity;
    setData((current) => ({
      ...current,
      spaceId,
      capacity:
        maxCapacity == null || current.capacity === ''
          ? current.capacity
          : Math.min(Number(current.capacity), maxCapacity),
    }));
  };
  return (
    <form
      onSubmit={(e) => {
        e.preventDefault();
        onSubmit({
          ...data,
          categoryId: Number(data.categoryId),
          spaceId: Number(data.spaceId),
          capacity: Number(data.capacity),
        });
      }}
    >
      <div className="eyebrow">GESTIÓN DE ACTIVIDADES</div>
      <h2>{initial.id ? 'Editar evento' : 'Crear evento'}</h2>
      <p className="muted">Completa los detalles. Puedes guardarlo como borrador.</p>
      <label>
        Título del evento
        <input
          required
          maxLength={150}
          value={data.title}
          onChange={(e) => field('title', e.target.value)}
          placeholder="Título de la actividad"
        />
      </label>
      <label>
        Descripción
        <textarea
          required
          minLength={10}
          maxLength={5000}
          rows={4}
          value={data.description}
          onChange={(e) => field('description', e.target.value)}
          placeholder="Descripción de la actividad"
        />
      </label>
      <div className="form-grid">
        <label>
          Categoría
          <select value={data.categoryId} onChange={(e) => field('categoryId', e.target.value)}>
            {meta.categories
              .filter((c) => c.active || c.id === data.categoryId)
              .map((c) => (
                <option key={c.id} value={c.id}>
                  {c.name}
                </option>
              ))}
          </select>
        </label>
        <label>
          Espacio
          <select required value={data.spaceId} onChange={(e) => changeSpace(e.target.value)}>
            {meta.spaces.map((s) => (
              <option key={s.id} value={s.id}>
                {s.name} · {s.capacity} personas
              </option>
            ))}
          </select>
        </label>
        <label>
          Fecha
          <input
            required
            type="date"
            min={dateOnly()}
            value={data.date}
            onChange={(e) => field('date', e.target.value)}
          />
        </label>
        <label>
          Cupo máximo
          <input
            required
            type="number"
            min="1"
            max={spaceCapacity}
            value={data.capacity}
            onChange={(e) => field('capacity', e.target.value)}
          />
        </label>
        <label>
          Hora de inicio
          <input
            required
            type="time"
            value={shortTime(data.startTime)}
            onChange={(e) => field('startTime', e.target.value)}
          />
        </label>
        <label>
          Hora de cierre
          <input
            required
            type="time"
            value={shortTime(data.endTime)}
            onChange={(e) => field('endTime', e.target.value)}
          />
        </label>
        <label>
          Ponente / titular
          <input
            maxLength={150}
            value={data.speaker}
            onChange={(e) => field('speaker', e.target.value)}
          />
        </label>
        <label>
          Dirigido a
          <input
            required
            maxLength={150}
            value={data.audience}
            onChange={(e) => field('audience', e.target.value)}
          />
        </label>
        <label>
          Diseño del cartel
          <select value={data.image} onChange={(e) => field('image', e.target.value)}>
            <option value="tech">Tecnología / azul</option>
            <option value="talk">Conferencia / futuro</option>
            <option value="culture">Cultura / collage</option>
            <option value="sport">Deporte / cancha</option>
          </select>
        </label>
        <label>
          Estado
          <select value={data.status} onChange={(e) => field('status', e.target.value)}>
            {(initial.id
              ? initial.status === 'BORRADOR'
                ? ['BORRADOR', 'PUBLICADA']
                : [initial.status]
              : ['BORRADOR', 'PUBLICADA']
            ).map((s) => (
              <option key={s} value={s}>
                {statusLabel[s]}
              </option>
            ))}
          </select>
        </label>
      </div>
      {data.requiresRegistration && (
        <label>
          Fecha límite de inscripción
          <input
            type="date"
            max={data.date}
            value={data.registrationDeadline || ''}
            onChange={(e) => field('registrationDeadline', e.target.value)}
          />
        </label>
      )}
      <div className="form-checks">
        <label>
          <input
            type="checkbox"
            checked={!!data.requiresRegistration}
            onChange={(e) => field('requiresRegistration', e.target.checked)}
          />
          Requiere inscripción
        </label>
        <label>
          <input
            type="checkbox"
            checked={!!data.requiresAttendance}
            onChange={(e) => field('requiresAttendance', e.target.checked)}
          />
          Registrar asistencia
        </label>
      </div>
      <div className="form-actions">
        <button className="button primary" disabled={busy} type="submit">
          {busy ? 'Guardando…' : 'Guardar evento'}
          <Check size={18} />
        </button>
      </div>
    </form>
  );
}
function Admin({ users, meta, busy, onChange, onCategory, onToggleCategory }) {
  const [name, setName] = useState('');
  return (
    <>
      <section className="panel admin-users">
        <h2>Usuarios y permisos</h2>
        <div className="table-scroll">
          <table>
            <thead>
              <tr>
                <th>Usuario</th>
                <th>Rol en SGEU</th>
                <th>Estado</th>
              </tr>
            </thead>
            <tbody>
              {users.map((u) => (
                <tr key={u.id}>
                  <td>
                    <strong>{u.name}</strong>
                    <small>{u.email}</small>
                  </td>
                  <td>
                    <select
                      aria-label={`Rol de ${u.name}`}
                      value={u.role}
                      disabled={busy}
                      onChange={(e) => onChange(u.id, { role: e.target.value })}
                    >
                      {Object.entries(roles).map(([k, v]) => (
                        <option key={k} value={k}>
                          {v}
                        </option>
                      ))}
                    </select>
                  </td>
                  <td>
                    <button
                      disabled={busy}
                      className={`status-button ${u.status === 'ACTIVO' ? 'active' : ''}`}
                      onClick={() =>
                        onChange(u.id, { status: u.status === 'ACTIVO' ? 'SUSPENDIDO' : 'ACTIVO' })
                      }
                    >
                      {u.status === 'ACTIVO' ? 'Activo' : 'Suspendido'}
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
      <section className="panel">
        <h2>Categorías del campus</h2>
        <div className="category-admin">
          {meta.categories.map((c) => (
            <button
              key={c.id}
              disabled={busy}
              className={`category-toggle ${c.active ? '' : 'off'}`}
              onClick={() => onToggleCategory(c)}
            >
              {c.name}
              {c.active ? <CheckCircle size={18} /> : <Circle size={18} />}
            </button>
          ))}
        </div>
        <form
          className="inline-form"
          onSubmit={async (e) => {
            e.preventDefault();
            const result = await onCategory({ name });
            if (result) setName('');
          }}
        >
          <input
            aria-label="Nombre de nueva categoría"
            required
            maxLength={60}
            placeholder="Nueva categoría"
            value={name}
            onChange={(e) => setName(e.target.value)}
          />
          <button className="button primary" disabled={busy}>
            <Plus size={19} />
            Agregar
          </button>
        </form>
        <p className="small-note">Selecciona una categoría para activarla o desactivarla.</p>
      </section>
    </>
  );
}
function Audit({ rows, loading }) {
  return (
    <section className="panel audit-panel">
      <div className="panel-heading">
        <h2>Historial de cambios</h2>
        <span className="small-note">Bitácora del módulo</span>
      </div>
      {loading ? (
        <p>Cargando movimientos…</p>
      ) : rows.length ? (
        <div className="table-scroll">
          <table>
            <thead>
              <tr>
                <th>Movimiento</th>
                <th>Actividad / detalle</th>
                <th>Usuario</th>
                <th>Fecha</th>
              </tr>
            </thead>
            <tbody>
              {rows.slice(0, 30).map((a) => (
                <tr key={a.id}>
                  <td>
                    <span className="audit-action">{a.action}</span>
                  </td>
                  <td>
                    <strong>{a.eventTitle || 'Administración'}</strong>
                    <small>{a.detail}</small>
                  </td>
                  <td>{a.actor}</td>
                  <td className="nowrap">
                    {new Intl.DateTimeFormat('es-MX', {
                      dateStyle: 'short',
                      timeStyle: 'short',
                      timeZone: 'America/Mexico_City',
                    }).format(new Date(a.createdAt))}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      ) : (
        <p className="muted">Los cambios realizados en el módulo aparecerán aquí.</p>
      )}
    </section>
  );
}
function TicketView({ data, onDownload }) {
  return (
    <div className="ticket-view">
      <div className="ticket-brand">
        <div className="brand-mark">
          S<span>·</span>
        </div>
        <strong>
          SGEU <span>/ TU ACCESO AL CAMPUS</span>
        </strong>
      </div>
      <div className="ticket-success">
        <CheckCircle size={37} weight="fill" />
        <span>Inscripción confirmada</span>
      </div>
      <h2>{data.event?.title}</h2>
      <div className="ticket-facts">
        <Fact
          icon={CalendarBlank}
          label="FECHA"
          value={data.event?.date ? fmt(data.event.date) : ''}
        />
        <Fact
          icon={Clock}
          label="HORARIO"
          value={`${shortTime(data.event?.startTime)} — ${shortTime(data.event?.endTime)} h`}
        />
        <Fact icon={MapPin} label="LUGAR" value={data.event?.location} />
      </div>
      <div className="ticket-person">
        <small>ESTUDIANTE</small>
        <strong>{data.student?.name}</strong>
        <span>{data.student?.control}</span>
      </div>
      <div className="ticket-folio">
        <span>FOLIO DE INSCRIPCIÓN</span>
        <strong>{data.folio}</strong>
        <small>Presenta este folio al registrar tu asistencia.</small>
      </div>
      <button className="button primary" onClick={onDownload}>
        <DownloadSimple size={20} />
        Descargar ficha imprimible
      </button>
      <p className="small-note">
        {data.mode === 'supabase' ? 'Comprobante de inscripción' : 'Comprobante de demostración'} ·
        No acredita asistencia.
      </p>
    </div>
  );
}
function saveFile(content, type, name) {
  const url = URL.createObjectURL(new Blob([content], { type }));
  const a = document.createElement('a');
  a.href = url;
  a.download = name;
  a.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}
const escapeHtml = (value) =>
  String(value ?? '').replace(
    /[&<>"']/g,
    (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c],
  );
function downloadTicket(data) {
  const e = data.event || {},
    s = data.student || {};
  const ticketKind =
    data.mode === 'supabase' ? 'Comprobante de inscripción' : 'Comprobante local de demostración';
  saveFile(
    `<!doctype html><html lang="es"><meta charset="utf-8"><title>Ficha SGEU ${escapeHtml(data.folio)}</title><style>body{font-family:Arial,sans-serif;max-width:640px;margin:60px auto;padding:30px;color:#14234f;border:2px solid #243c8f}h1{font-size:30px}dt{color:#65708a;margin-top:20px}dd{margin:5px 0;font-size:18px}strong{font-size:23px}footer{border-top:1px dashed #999;margin-top:30px;padding-top:20px;font-size:13px}@media print{body{margin:0}}</style><h3>SGEU · TEC DE MORELIA</h3><h1>${escapeHtml(e.title)}</h1><dl><dt>Estudiante</dt><dd>${escapeHtml(s.name)} · ${escapeHtml(s.control)}</dd><dt>Fecha y horario</dt><dd>${escapeHtml(e.date)} · ${escapeHtml(e.startTime)} — ${escapeHtml(e.endTime)}</dd><dt>Lugar</dt><dd>${escapeHtml(e.location)}</dd><dt>Folio de inscripción</dt><dd><strong>${escapeHtml(data.folio)}</strong></dd></dl><footer>Presenta este folio para registrar tu asistencia.<br>${ticketKind}. La inscripción no acredita asistencia.<br>Puedes imprimir esta ficha o guardarla como PDF desde tu navegador.</footer></html>`,
    'text/html;charset=utf-8',
    `Ficha-SGEU-${data.folio}.html`,
  );
}
function downloadCsv({ event, rows }) {
  const cell = (v) =>
    `"${String(v ?? '')
      .replace(/^[=+@\-]/, "'")
      .replaceAll('"', '""')}"`;
  saveFile(
    '\uFEFF' +
      [
        ['Nombre', 'Control', 'Folio', 'Estado', 'Asistencia'],
        ...rows.map((r) => [
          r.name,
          r.control,
          r.folio,
          r.status,
          r.attended ? 'Presente' : 'Sin registrar',
        ]),
      ]
        .map((row) => row.map(cell).join(','))
        .join('\r\n'),
    'text/csv;charset=utf-8',
    `Participantes-${event.id}.csv`,
  );
}
createRoot(document.getElementById('root')).render(
  new URLSearchParams(location.search).get('modulo') === 'eventos' ? (
    <EventosSupabase
      EventForm={EventForm}
      Welcome={Welcome}
      Modal={Modal}
      imageSrc={imageSrc}
      statusLabel={statusLabel}
    />
  ) : (
    <App />
  ),
);
