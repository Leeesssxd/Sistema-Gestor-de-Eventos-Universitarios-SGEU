begin;
-- Consultar el rol sin recursión cuando una política de usuarios requiere el rol actual.
create or replace function public.rol_eventos() returns smallint language sql stable security definer set search_path='' as $$
 select rol_id from public.usuarios_sgeu where id=auth.uid() and estado_acceso='ACTIVO'
$$;
revoke all on function public.rol_eventos() from public,anon;
grant execute on function public.rol_eventos() to authenticated;
create policy supervision_usuarios on public.usuarios_sgeu for select to authenticated using(public.rol_eventos()=3);
create policy administrar_perfiles on public.usuarios_sgeu for update to authenticated
 using(public.rol_eventos()=3 and id<>auth.uid()) with check(public.rol_eventos()=3 and id<>auth.uid());
grant update(rol_id,estado_acceso) on public.usuarios_sgeu to authenticated;
create policy alta_categoria on public.categorias for insert to authenticated with check(public.rol_eventos()=3 and length(trim(nombre))>0);
create policy editar_categoria on public.categorias for update to authenticated using(public.rol_eventos()=3) with check(public.rol_eventos()=3 and length(trim(nombre))>0);
grant insert(nombre),update(nombre,activa) on public.categorias to authenticated;
grant select on public.historial_cambios to authenticated;
create policy supervision_bitacora on public.historial_cambios for select to authenticated using(public.rol_eventos()=3);
commit;
