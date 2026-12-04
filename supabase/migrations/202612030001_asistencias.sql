begin;

-- Preserve existing attendance records as present; a correction keeps the same row.
alter table public.asistencias
  add column if not exists asistio boolean not null default true,
  add column if not exists registrado_por uuid references public.usuarios_sgeu(id);
alter table public.asistencias alter column hora_entrada drop not null;

-- The table remains private. Only the scoped RPCs below may read or write attendance.
revoke all on public.asistencias from public, anon, authenticated;

create or replace function public.sgeu_participantes(p_actividad integer)
returns table (
  inscripcion_id bigint,
  usuario_id uuid,
  nombre text,
  matricula text,
  folio text,
  estado_inscripcion text,
  asistio boolean,
  estado_asistencia text,
  fecha_hora_registro timestamptz,
  hora_entrada time,
  registrado_por uuid
)
language plpgsql stable security definer set search_path = '' as $$
declare
  v_usuario uuid := auth.uid();
  v_rol smallint := public.rol_eventos();
begin
  if v_usuario is null or v_rol is null or v_rol not in (2, 3) then
    raise exception 'Se requiere una cuenta de personal autorizado o administrador activa.' using errcode = '42501';
  end if;
  if not exists (
    select 1 from public.actividades a
    where a.id = p_actividad and (v_rol = 3 or a.responsable_id = v_usuario)
  ) then
    raise exception 'No tienes permiso para consultar los participantes de esta actividad.' using errcode = '42501';
  end if;

  -- Include cancelled registrations for historical exports; their status is explicit.
  return query
  select i.id, i.estudiante_id, u.nombre_completo, u.matricula, i.folio_ficha,
    i.estado, coalesce(a.asistio, false), a.estado, a.fecha_hora_registro,
    a.hora_entrada, a.registrado_por
  from public.inscripciones i
  join public.usuarios_sgeu u on u.id = i.estudiante_id
  left join public.asistencias a on a.inscripcion_id = i.id
  where i.actividad_id = p_actividad
  order by u.nombre_completo, i.id;
end
$$;

create or replace function public.sgeu_cambiar_asistencia(p_inscripcion bigint, p_asistio boolean)
returns jsonb
language plpgsql security definer set search_path = '' as $$
declare
  v_usuario uuid := auth.uid();
  v_rol smallint := public.rol_eventos();
  v_evento public.actividades%rowtype;
  v_inscripcion public.inscripciones%rowtype;
  v_anterior public.asistencias%rowtype;
  v_nueva public.asistencias%rowtype;
  v_ahora timestamptz;
begin
  if v_usuario is null or v_rol is null or v_rol not in (2, 3) then
    raise exception 'Se requiere una cuenta de personal autorizado o administrador activa.' using errcode = '42501';
  end if;
  if p_asistio is null then
    raise exception 'Indica si la persona asistió.' using errcode = '22023';
  end if;

  -- Lock the event first, matching the enrollment RPC lock order. This prevents
  -- races with registration cancellation, event cancellation and parallel toggles.
  select a.* into v_evento
  from public.actividades a
  where a.id = (select i.actividad_id from public.inscripciones i where i.id = p_inscripcion)
    and (v_rol = 3 or a.responsable_id = v_usuario)
  for update;
  if not found then
    raise exception 'No tienes permiso para registrar asistencia en esta actividad.' using errcode = '42501';
  end if;
  if v_evento.estado not in ('PUBLICADA', 'MODIFICADA', 'FINALIZADA') then
    raise exception 'No se puede registrar asistencia en una actividad cancelada o en borrador.' using errcode = '22023';
  end if;
  if not v_evento.requiere_asistencia then
    raise exception 'Esta actividad no requiere registro de asistencia.' using errcode = '22023';
  end if;

  select i.* into v_inscripcion from public.inscripciones i
  where i.id = p_inscripcion and i.actividad_id = v_evento.id for update;
  if not found or v_inscripcion.estado <> 'ACTIVA' then
    raise exception 'Se requiere una inscripción activa para registrar asistencia.' using errcode = '22023';
  end if;

  select a.* into v_anterior from public.asistencias a
  where a.inscripcion_id = p_inscripcion for update;

  -- Repeating a confirmed value does not change its timestamp, correction state
  -- or audit history. A person never marked present is already absent.
  if (v_anterior.id is null and not p_asistio)
    or (v_anterior.id is not null and v_anterior.asistio = p_asistio) then
    return jsonb_build_object(
      'inscripcion_id', p_inscripcion, 'asistio', p_asistio,
      'estado_asistencia', v_anterior.estado,
      'fecha_hora_registro', v_anterior.fecha_hora_registro
    );
  end if;

  v_ahora := clock_timestamp();
  if v_anterior.id is null then
    insert into public.asistencias
      (inscripcion_id, fecha_hora_registro, hora_entrada, estado, asistio, registrado_por)
    values
      (p_inscripcion, v_ahora, (v_ahora at time zone 'America/Mexico_City')::time,
       'REGISTRADA', true, v_usuario)
    returning * into v_nueva;
  else
    update public.asistencias a
    set asistio = p_asistio, estado = 'CORREGIDA', registrado_por = v_usuario,
      fecha_hora_registro = v_ahora,
      hora_entrada = case when p_asistio then (v_ahora at time zone 'America/Mexico_City')::time else null end
    where a.id = v_anterior.id
    returning a.* into v_nueva;
  end if;

  insert into public.historial_cambios
    (usuario_id, actividad_id, actividad_original, campo_modificado, valor_anterior, valor_nuevo)
  values
    (v_usuario, v_evento.id, v_evento.id,
     case when v_anterior.id is null then 'ASISTENCIA_REGISTRADA' else 'ASISTENCIA_CORREGIDA' end,
     case when v_anterior.id is null then null else to_jsonb(v_anterior) end,
     to_jsonb(v_nueva));

  return jsonb_build_object(
    'inscripcion_id', p_inscripcion, 'asistio', v_nueva.asistio,
    'estado_asistencia', v_nueva.estado,
    'fecha_hora_registro', v_nueva.fecha_hora_registro
  );
end
$$;

-- A cancelled reservation must never carry a previous presence into a later
-- enrollment. Keep the attendance row and its audit trail instead of deleting it.
create or replace function public.sgeu_corregir_asistencia_cancelada()
returns trigger
language plpgsql security definer set search_path = '' as $$
declare
  v_anterior public.asistencias%rowtype;
  v_nueva public.asistencias%rowtype;
begin
  select a.* into v_anterior from public.asistencias a
  where a.inscripcion_id = new.id and a.asistio for update;
  if not found then return new; end if;

  update public.asistencias a
  set asistio = false, estado = 'CORREGIDA', registrado_por = auth.uid(),
    fecha_hora_registro = clock_timestamp(), hora_entrada = null
  where a.id = v_anterior.id returning a.* into v_nueva;

  insert into public.historial_cambios
    (usuario_id, actividad_id, actividad_original, campo_modificado, valor_anterior, valor_nuevo)
  values
    (auth.uid(), new.actividad_id, new.actividad_id,
     'ASISTENCIA_CORREGIDA_POR_CANCELACION', to_jsonb(v_anterior), to_jsonb(v_nueva));
  return new;
end
$$;

drop trigger if exists sgeu_asistencia_cancelada on public.inscripciones;
create trigger sgeu_asistencia_cancelada
after update of estado on public.inscripciones
for each row when (old.estado = 'ACTIVA' and new.estado = 'CANCELADA')
execute function public.sgeu_corregir_asistencia_cancelada();
revoke all on function public.sgeu_corregir_asistencia_cancelada() from public, anon, authenticated;

revoke all on function public.sgeu_participantes(integer), public.sgeu_cambiar_asistencia(bigint, boolean) from public, anon;
grant execute on function public.sgeu_participantes(integer), public.sgeu_cambiar_asistencia(bigint, boolean) to authenticated;
notify pgrst, 'reload schema';

commit;
