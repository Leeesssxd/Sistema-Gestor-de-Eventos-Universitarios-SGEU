begin;
create extension if not exists btree_gist with schema extensions;
set local search_path = public, extensions;
create table public.roles (
 id smallint primary key, nombre text not null unique
);
insert into public.roles values (1,'ESTUDIANTE'),(2,'PERSONAL_AUTORIZADO'),(3,'ADMINISTRADOR');
create table public.usuarios_sgeu (
 id uuid primary key references auth.users(id), sim_usuario_id bigint unique,
 matricula text unique, correo_institucional text unique, nombre_completo text not null,
 rol_id smallint not null references public.roles, estado_acceso text not null default 'ACTIVO'
 check (estado_acceso in ('ACTIVO','SUSPENDIDO'))
);
create table public.categorias (
 id integer generated always as identity primary key, nombre text not null unique,
 descripcion text, activa boolean not null default true
);
create table public.espacios_sim (
 id integer generated always as identity primary key, clave_salon_siae text not null unique,
 nombre_espacio text not null, edificio text not null, capacidad_instalada integer not null check(capacidad_instalada>0)
);
create table public.actividades (
 id integer generated always as identity primary key, nombre text not null check(length(trim(nombre)) between 1 and 150),
 descripcion text not null check(length(trim(descripcion)) between 10 and 5000),
 fecha date not null, horario_inicio time not null, horario_fin time not null check(horario_fin>horario_inicio),
 espacio_id integer not null references public.espacios_sim, responsable_id uuid not null default auth.uid() references public.usuarios_sgeu,
 categoria_id integer not null references public.categorias, capacidad_maxima integer not null check(capacidad_maxima>0),
 requiere_inscripcion boolean not null, requiere_asistencia boolean not null, fecha_limite_inscripcion date check(fecha_limite_inscripcion<=fecha),
 estado text not null default 'BORRADOR' check(estado in ('BORRADOR','PUBLICADA','MODIFICADA','CANCELADA','FINALIZADA')),
 ponente text not null default '', publico text not null, imagen text not null,
 exclude using gist (espacio_id with =, tsrange(fecha+horario_inicio,fecha+horario_fin,'[)') with &&)
 where (estado in ('PUBLICADA','MODIFICADA'))
);
create table public.inscripciones (
 id bigint generated always as identity primary key, actividad_id integer not null references public.actividades,
 estudiante_id uuid not null references public.usuarios_sgeu, folio_ficha text unique not null,
 fecha_hora_inscripcion timestamptz default now() not null, estado text not null check(estado in ('ACTIVA','CANCELADA')),
 unique(actividad_id,estudiante_id)
);
create table public.asistencias (
 id bigint generated always as identity primary key, inscripcion_id bigint unique not null references public.inscripciones,
 fecha_hora_registro timestamptz not null default now(), hora_entrada time not null, estado text not null check(estado in ('REGISTRADA','CORREGIDA'))
);
create table public.notificaciones (
 id bigint generated always as identity primary key, usuario_id uuid not null references public.usuarios_sgeu,
 actividad_id integer not null references public.actividades, tipo text not null, mensaje text not null,
 fecha_hora timestamptz not null default now(), leida boolean not null default false
);
create table public.historial_cambios (
 id bigint generated always as identity primary key, usuario_id uuid references public.usuarios_sgeu,
 actividad_id integer references public.actividades on delete set null, actividad_original integer not null,
 fecha_hora timestamptz not null default now(), campo_modificado text not null, valor_anterior jsonb, valor_nuevo jsonb
);
create function public.validar_actividad() returns trigger language plpgsql security definer set search_path='' as $$
begin
 if new.capacidad_maxima > (select capacidad_instalada from public.espacios_sim where id=new.espacio_id)
 or new.capacidad_maxima < (select count(*) from public.inscripciones where actividad_id=new.id and estado='ACTIVA') then
 raise exception 'El cupo debe respetar el aforo y las inscripciones activas'; end if;
 if tg_op='INSERT' or new.categoria_id<>old.categoria_id then
 if not exists(select 1 from public.categorias where id=new.categoria_id and activa) then raise exception 'Categoría inactiva'; end if;
 end if;
 if tg_op='UPDATE' then
 if old.estado in ('FINALIZADA','CANCELADA') or (old.estado<>'BORRADOR' and new.estado='BORRADOR') then raise exception 'Transición de estado no permitida'; end if;
 if old.estado in ('PUBLICADA','MODIFICADA') and new.estado='PUBLICADA' and new is distinct from old then new.estado='MODIFICADA'; end if;
 end if;
 return new;
end $$;
create trigger validar before insert or update on public.actividades for each row execute function public.validar_actividad();
create function public.registrar_cambio() returns trigger language plpgsql security definer set search_path='' as $$
declare anterior jsonb; nuevo jsonb; actividad integer;
begin
 if tg_op<>'INSERT' then anterior:=to_jsonb(old); end if;
 if tg_op<>'DELETE' then nuevo:=to_jsonb(new); end if;
 actividad:=coalesce(new.id, old.id);
 insert into public.historial_cambios(usuario_id,actividad_id,actividad_original,campo_modificado,valor_anterior,valor_nuevo)
 select auth.uid(),new.id,actividad,k,anterior->k,nuevo->k from jsonb_object_keys(coalesce(nuevo,anterior)) k
 where anterior->k is distinct from nuevo->k;
 if tg_op='UPDATE' and old is distinct from new then
 insert into public.notificaciones(usuario_id,actividad_id,tipo,mensaje)
 select estudiante_id,new.id,case when new.estado='CANCELADA' then 'CANCELACION' else 'MODIFICACION' end,
 format('%s · %s · %s %s · %s',new.nombre,new.estado,new.fecha,new.horario_inicio,(select nombre_espacio from public.espacios_sim where id=new.espacio_id))
 from public.inscripciones where actividad_id=new.id and estado='ACTIVA';
 end if;
 return null;
end $$;
create trigger auditar after insert or update or delete on public.actividades for each row execute function public.registrar_cambio();

do $$ declare t text; begin
 foreach t in array array['roles','usuarios_sgeu','categorias','espacios_sim','actividades','inscripciones','asistencias','notificaciones','historial_cambios'] loop
 execute format('alter table public.%I enable row level security',t);
 execute format('revoke all on public.%I from public,anon,authenticated',t);
 end loop;
end $$;
grant select on public.roles,public.usuarios_sgeu,public.categorias,public.espacios_sim,public.actividades,public.notificaciones to authenticated;
grant insert(nombre,descripcion,fecha,horario_inicio,horario_fin,espacio_id,categoria_id,capacidad_maxima,requiere_inscripcion,requiere_asistencia,fecha_limite_inscripcion,estado,ponente,publico,imagen),
update(nombre,descripcion,fecha,horario_inicio,horario_fin,espacio_id,categoria_id,capacidad_maxima,requiere_inscripcion,requiere_asistencia,fecha_limite_inscripcion,estado,ponente,publico,imagen),delete on public.actividades to authenticated;
create policy perfil on public.usuarios_sgeu for select to authenticated using(id=auth.uid() and estado_acceso='ACTIVO');
create function public.rol_eventos() returns smallint language sql stable security invoker set search_path='' as $$
 select rol_id from public.usuarios_sgeu where id=auth.uid() and estado_acceso='ACTIVO'
$$;
create policy catalogo on public.roles for select to authenticated using(public.rol_eventos() is not null);
create policy catalogo on public.categorias for select to authenticated using(public.rol_eventos() is not null);
create policy catalogo on public.espacios_sim for select to authenticated using(public.rol_eventos() is not null);
create policy avisos on public.notificaciones for select to authenticated using(usuario_id=auth.uid() and public.rol_eventos() is not null);
create policy consulta on public.actividades for select to authenticated using(public.rol_eventos() is not null and (estado<>'BORRADOR' or responsable_id=auth.uid() or public.rol_eventos()=3));
create policy alta on public.actividades for insert to authenticated with check(public.rol_eventos() in (2,3) and responsable_id=auth.uid() and estado in ('BORRADOR','PUBLICADA'));
create policy editar on public.actividades for update to authenticated using(public.rol_eventos()=3 or (public.rol_eventos()=2 and responsable_id=auth.uid()));
create policy eliminar on public.actividades for delete to authenticated using(estado='BORRADOR' and (public.rol_eventos()=3 or (public.rol_eventos()=2 and responsable_id=auth.uid())));
insert into public.categorias(nombre) values ('Conferencia'),('Taller'),('Curso'),('Cultural');
commit;
