import React, { useEffect, useState } from 'react';
const roles = { 1: 'Estudiante', 2: 'Personal autorizado', 3: 'Administrador' };
export default function AdministracionEventos({
  db,
  result,
  uid,
  section,
  meta,
  refreshCategories,
}) {
  const [rows, setRows] = useState([]),
    [error, setError] = useState(''),
    [busy, setBusy] = useState(false),
    [revision, reload] = useState(0);
  useEffect(() => {
    let active = true;
    setRows([]);
    setError('');
    if (section === 'Usuarios' || section === 'Bitácora') {
      const query =
        section === 'Usuarios'
          ? db
              .from('usuarios_sgeu')
              .select('id,nombre_completo,correo_institucional,rol_id,estado_acceso')
              .order('nombre_completo')
          : db
              .from('historial_cambios')
              .select(
                'id,usuario_id,actividad_original,fecha_hora,campo_modificado,valor_anterior,valor_nuevo',
              )
              .order('id', { ascending: false })
              .limit(100);
      result(query)
        .then((data) => {
          if (active) setRows(data);
        })
        .catch((e) => {
          if (active) setError(e.message);
        });
    }
    return () => {
      active = false;
    };
  }, [db, section, revision, result]);
  async function save(query) {
    setBusy(true);
    setError('');
    try {
      await result(query.select('id').single());
      if (section === 'Categorías') await refreshCategories();
      else reload((v) => v + 1);
    } catch (e) {
      setError(e.message);
    } finally {
      setBusy(false);
    }
  }
  return (
    <section className="role-admin">
      <h2>{section}</h2>
      {section === 'Usuarios' &&
        rows.map((user) => (
          <form
            key={user.id + user.rol_id + user.estado_acceso}
            onSubmit={(e) => {
              e.preventDefault();
              const fields = new FormData(e.currentTarget);
              save(
                db
                  .from('usuarios_sgeu')
                  .update({
                    rol_id: Number(fields.get('role')),
                    estado_acceso: fields.get('state'),
                  })
                  .eq('id', user.id),
              );
            }}
          >
            <strong>{user.nombre_completo}</strong>
            <label>
              Rol
              <select name="role" defaultValue={user.rol_id} disabled={user.id === uid}>
                {Object.entries(roles).map(([id, name]) => (
                  <option key={id} value={id}>
                    {name}
                  </option>
                ))}
              </select>
            </label>
            <label>
              Acceso
              <select name="state" defaultValue={user.estado_acceso} disabled={user.id === uid}>
                <option>ACTIVO</option>
                <option>SUSPENDIDO</option>
              </select>
            </label>
            {user.id !== uid && (
              <button className="button secondary" disabled={busy}>
                Guardar
              </button>
            )}
          </form>
        ))}
      {section === 'Categorías' && (
        <>
          <form
            onSubmit={(e) => {
              e.preventDefault();
              const input = e.currentTarget.elements.nombre;
              save(db.from('categorias').insert({ nombre: input.value.trim() }));
            }}
          >
            <label>
              Nueva categoría
              <input required name="nombre" />
            </label>
            <button className="button primary" disabled={busy}>
              Crear categoría
            </button>
          </form>
          {meta.categories.map((c) => (
            <form
              key={c.id + c.name + String(c.active)}
              onSubmit={(e) => {
                e.preventDefault();
                const fields = new FormData(e.currentTarget);
                save(
                  db
                    .from('categorias')
                    .update({ nombre: fields.get('name').trim(), activa: fields.has('active') })
                    .eq('id', c.id),
                );
              }}
            >
              <label>
                Nombre
                <input required name="name" defaultValue={c.name} />
              </label>
              <label>
                <input type="checkbox" name="active" defaultChecked={c.active} /> Activa
              </label>
              <button disabled={busy} className="button secondary">
                Guardar
              </button>
            </form>
          ))}
        </>
      )}
      {section === 'Bitácora' && (
        <>
          <p>Últimos 100 cambios de actividades</p>
          {rows.map((r) => (
            <details key={r.id}>
              <summary>
                {new Date(r.fecha_hora).toLocaleString('es-MX')} · Evento {r.actividad_original} ·{' '}
                {r.campo_modificado}
              </summary>
              <p>
                Anterior: {JSON.stringify(r.valor_anterior)} · Nuevo:{' '}
                {JSON.stringify(r.valor_nuevo)}
              </p>
              <p>Usuario: {r.usuario_id}</p>
            </details>
          ))}
        </>
      )}
      <p role="status">{error}</p>
    </section>
  );
}
