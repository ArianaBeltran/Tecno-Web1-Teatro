-- =============================================================
-- Teatro UCB · Reprogramar la cartelera
-- Ejecútalo en Supabase → SQL Editor cuando las funciones ya pasaron
-- (por ejemplo, antes de la defensa). No borra nada: las funciones
-- pasadas quedan como "Finalizada" y se agregan fechas nuevas.
-- (También puedes crear funciones desde el panel /admin → Obras.)
-- =============================================================

with obras_orden as (
  select id, row_number() over (order by destacada desc, nombre) - 1 as semana
  from public.obras where activo
),
base as (
  select (date_trunc('week', now() at time zone 'America/La_Paz')::date + 4) as viernes
)
insert into public.funciones (obra_id, fecha_hora)
select o.id, ((b.viernes + (7 * (1 + o.semana::int / 2) + d.dia)) + d.hora) at time zone 'America/La_Paz'
from obras_orden o
cross join base b
cross join lateral (
  select * from (values (0, time '19:30', 0), (1, time '19:30', 0), (2, time '18:00', 0),
                        (-1, time '20:00', 1), (1, time '16:00', 1), (2, time '20:30', 1)) as h(dia, hora, turno)
  where h.turno = o.semana::int % 2
) as d
where not exists (select 1 from public.funciones f where f.obra_id = o.id and f.fecha_hora > now())
on conflict (obra_id, fecha_hora) do nothing;

-- Verificación
select o.nombre, f.fecha_hora at time zone 'America/La_Paz' as hora_la_paz
from public.funciones f join public.obras o on o.id = f.obra_id
where f.fecha_hora > now()
order by f.fecha_hora;
