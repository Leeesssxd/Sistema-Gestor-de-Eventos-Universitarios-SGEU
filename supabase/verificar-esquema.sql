-- Inventario de solo lectura. No consulta registros de usuarios.
select t.table_name, c.ordinal_position, c.column_name, c.udt_name
from information_schema.tables t
join information_schema.columns c using (table_schema, table_name)
where t.table_schema = 'public' and t.table_type = 'BASE TABLE'
order by t.table_name, c.ordinal_position;

select tablename, policyname, cmd, roles
from pg_policies
where schemaname = 'public'
order by tablename, policyname;
