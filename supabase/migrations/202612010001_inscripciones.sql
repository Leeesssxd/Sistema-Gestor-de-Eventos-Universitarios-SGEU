begin;

create index if not exists sgeu_inscripciones_activas
  on public.inscripciones (actividad_id) where estado = 'ACTIVA';

create or replace function public.sgeu_cupos()
returns table (actividad_id integer, inscritos integer, mi_id bigint, mi_estado text, mi_folio text, mi_fecha timestamptz, puedo_inscribirme boolean)
language sql stable security definer set search_path = '' as $$
  select a.id, count(i.id)::integer, m.id, m.estado, m.folio_ficha, m.fecha_hora_inscripcion,
    a.estado in ('PUBLICADA','MODIFICADA') and a.requiere_inscripcion
      and (a.fecha + a.horario_inicio) > (now() at time zone 'America/Mexico_City')
      and (a.fecha_limite_inscripcion is null or a.fecha_limite_inscripcion >= (now() at time zone 'America/Mexico_City')::date)
  from public.actividades a
  join public.usuarios_sgeu u on u.id = auth.uid() and u.estado_acceso = 'ACTIVO'
  left join public.inscripciones m on m.actividad_id = a.id and m.estudiante_id = u.id
  left join public.inscripciones i on i.actividad_id = a.id and i.estado = 'ACTIVA'
  where a.estado <> 'BORRADOR' or a.responsable_id = u.id or u.rol_id = 3
  group by a.id, m.id
$$;

create or replace function public.sgeu_cambiar_inscripcion(p_actividad integer, p_inscribir boolean)
returns bigint
language plpgsql security definer set search_path = '' as $$
declare
  v_estudiante uuid := auth.uid();
  v_evento public.actividades%rowtype;
  v_inscripcion public.inscripciones%rowtype;
  v_ahora timestamp;
begin
  if p_inscribir is null or not exists (
    select 1 from public.usuarios_sgeu
    where id = v_estudiante and rol_id = 1 and estado_acceso = 'ACTIVO'
  ) then
    raise exception 'Se requiere una cuenta de estudiante activa.' using errcode = '42501';
  end if;

  -- Comparar el cupo y escribir la inscripción bajo el mismo bloqueo.
  select * into v_evento from public.actividades
    where id = p_actividad and estado <> 'BORRADOR' for update;
  if not found then raise exception 'El evento no está disponible.'; end if;
  select * into v_inscripcion from public.inscripciones
    where actividad_id = p_actividad and estudiante_id = v_estudiante;
  v_ahora := clock_timestamp() at time zone 'America/Mexico_City';

  if p_inscribir then
    if v_evento.estado not in ('PUBLICADA', 'MODIFICADA') or not v_evento.requiere_inscripcion
      or v_evento.fecha + v_evento.horario_inicio <= v_ahora
      or v_evento.fecha_limite_inscripcion < v_ahora::date then
      raise exception 'La inscripción para este evento está cerrada.';
    end if;
    if v_inscripcion.estado = 'ACTIVA' then return v_inscripcion.id; end if;
    if (select count(*) from public.inscripciones where actividad_id = p_actividad and estado = 'ACTIVA')
      >= v_evento.capacidad_maxima then
      raise exception 'Ya no hay lugares disponibles.';
    end if;

    insert into public.inscripciones (actividad_id, estudiante_id, folio_ficha, estado)
    values (p_actividad, v_estudiante, 'SGEU-' || upper(replace(gen_random_uuid()::text, '-', '')), 'ACTIVA')
    on conflict (actividad_id, estudiante_id) do update
      set estado = 'ACTIVA', fecha_hora_inscripcion = now()
    returning * into v_inscripcion;
  else
    if v_inscripcion.id is null or v_inscripcion.estado = 'CANCELADA' then return v_inscripcion.id; end if;
    if v_evento.estado = 'FINALIZADA' or v_evento.fecha + v_evento.horario_inicio <= v_ahora then
      raise exception 'Ya no se puede cancelar esta inscripción.';
    end if;

    update public.inscripciones set estado = 'CANCELADA' where id = v_inscripcion.id;
  end if;

  insert into public.notificaciones (usuario_id, actividad_id, tipo, mensaje)
  values (v_estudiante, p_actividad,
    case when p_inscribir then 'INSCRIPCIÓN' else 'CANCELACIÓN' end,
    case when p_inscribir then 'Inscripción confirmada: ' else 'Inscripción cancelada: ' end || v_evento.nombre);

  return v_inscripcion.id;
end
$$;

revoke all on function public.sgeu_cupos(), public.sgeu_cambiar_inscripcion(integer, boolean) from public, anon;
grant execute on function public.sgeu_cupos(), public.sgeu_cambiar_inscripcion(integer, boolean) to authenticated;
notify pgrst, 'reload schema';

commit;
