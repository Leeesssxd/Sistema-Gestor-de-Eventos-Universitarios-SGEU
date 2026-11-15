-- Espacio ficticio para desarrollo. En producción importar las claves del catálogo SIM.
insert into public.espacios_sim(clave_salon_siae,nombre_espacio,edificio,capacidad_instalada)
values ('PRUEBA-01','Sala de prueba','Desarrollo',40) on conflict(clave_salon_siae) do nothing;
