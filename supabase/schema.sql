-- =====================================================================
--  TEATRO UCB · Base de datos completa para Supabase
--  Cómo usarlo:
--    1. Crea un proyecto nuevo en https://supabase.com
--    2. Abre  SQL Editor → New query, pega TODO este archivo y pulsa RUN.
--    3. Se puede ejecutar varias veces: no borra datos existentes.
--
--  Crea: perfiles (roles usuario/admin), obras, funciones, reservas,
--  asientos ocupados, reseñas, inscripciones a talleres, vista de
--  reportes, funciones RPC seguras y el bucket "media" para subir
--  pósters, banners y avances de video desde el panel de administración.
-- =====================================================================

create extension if not exists pgcrypto;

-- ---------------------------------------------------------------------
-- 1. PERFILES Y ROLES
-- ---------------------------------------------------------------------
create table if not exists public.perfiles (
  id uuid primary key references auth.users(id) on delete cascade,
  email text not null default '',
  nombre text not null default '',
  telefono text,
  rol text not null default 'usuario' check (rol in ('usuario', 'admin')),
  activo boolean not null default true,
  created_at timestamptz not null default now()
);

create or replace function public.es_admin()
returns boolean
language sql stable security definer
set search_path = public, pg_temp
as $$
  select exists (
    select 1 from public.perfiles
    where id = auth.uid() and rol = 'admin' and activo
  );
$$;

-- Crea el perfil automáticamente cuando alguien se registra.
create or replace function public.crear_perfil_usuario()
returns trigger
language plpgsql security definer
set search_path = public, pg_temp
as $$
begin
  insert into public.perfiles (id, email, nombre, telefono)
  values (
    new.id,
    coalesce(new.email, ''),
    coalesce(new.raw_user_meta_data ->> 'nombre', ''),
    new.raw_user_meta_data ->> 'telefono'
  )
  on conflict (id) do update set email = excluded.email;
  return new;
end;
$$;

drop trigger if exists al_crear_usuario_perfil on auth.users;
create trigger al_crear_usuario_perfil
  after insert on auth.users
  for each row execute function public.crear_perfil_usuario();

-- Perfiles de usuarios que ya existían antes de correr este script.
insert into public.perfiles (id, email, nombre)
select id, coalesce(email, ''), coalesce(raw_user_meta_data ->> 'nombre', '')
from auth.users
on conflict (id) do nothing;

-- El administrador cambia roles con esta función (nadie puede darse admin a sí mismo).
create or replace function public.cambiar_rol(p_usuario uuid, p_rol text)
returns void
language plpgsql security definer
set search_path = public, pg_temp
as $$
begin
  if not public.es_admin() then
    raise exception 'Solo un administrador puede cambiar roles';
  end if;
  if p_rol not in ('usuario', 'admin') then
    raise exception 'Rol no válido';
  end if;
  if p_usuario = auth.uid() and p_rol <> 'admin' then
    raise exception 'No puedes quitarte el rol de administrador a ti mismo';
  end if;
  update public.perfiles set rol = p_rol where id = p_usuario;
end;
$$;

-- ---------------------------------------------------------------------
-- 2. OBRAS Y FUNCIONES (cartelera)
-- ---------------------------------------------------------------------
create table if not exists public.obras (
  id uuid primary key default gen_random_uuid(),
  slug text not null unique,
  nombre text not null unique,
  genero text not null default 'drama',
  autor text not null default '',
  sinopsis text not null default '',
  duracion_min integer check (duracion_min is null or duracion_min between 10 and 400),
  clasificacion text not null default 'Todo público',
  poster_url text,
  banner_url text,
  trailer_url text,
  destacada boolean not null default false,
  activo boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- Columnas nuevas por si la tabla ya existía con una versión anterior.
alter table public.obras add column if not exists slug text;
alter table public.obras add column if not exists duracion_min integer;
alter table public.obras add column if not exists clasificacion text not null default 'Todo público';
alter table public.obras add column if not exists poster_url text;
alter table public.obras add column if not exists banner_url text;
alter table public.obras add column if not exists trailer_url text;
alter table public.obras add column if not exists destacada boolean not null default false;
alter table public.obras add column if not exists activo boolean not null default true;
alter table public.obras add column if not exists updated_at timestamptz not null default now();

create table if not exists public.funciones (
  id uuid primary key default gen_random_uuid(),
  obra_id uuid not null references public.obras(id) on delete cascade,
  fecha_hora timestamptz not null,
  sala text not null default 'Auditorio UCB · La Paz',
  created_at timestamptz not null default now(),
  unique (obra_id, fecha_hora)
);
alter table public.funciones add column if not exists sala text not null default 'Auditorio UCB · La Paz';

create or replace function public.tocar_updated_at()
returns trigger language plpgsql as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

drop trigger if exists obras_updated_at on public.obras;
create trigger obras_updated_at before update on public.obras
  for each row execute function public.tocar_updated_at();

-- ---------------------------------------------------------------------
-- 3. RESERVAS
--    Sala: filas A–H × 12 butacas.  A–B Platea VIP Bs 80 · C–F Platea Bs 60
--    · G–H Balcón Bs 40.  (Debe coincidir con src/config/constants.js)
-- ---------------------------------------------------------------------
create table if not exists public.reservas (
  id uuid primary key default gen_random_uuid(),
  codigo text not null unique,
  funcion_id uuid not null references public.funciones(id) on delete restrict,
  usuario_id uuid references auth.users(id) on delete set null,
  nombre text not null,
  email text not null default '',
  asientos text[] not null,
  total numeric(10,2) not null check (total >= 0),
  estado text not null default 'confirmada' check (estado in ('confirmada', 'cancelada')),
  created_at timestamptz not null default now(),
  cancelada_en timestamptz
);

-- Una fila por butaca ocupada: la clave primaria impide vender dos veces la misma butaca.
create table if not exists public.reserva_asientos (
  funcion_id uuid not null references public.funciones(id) on delete cascade,
  asiento text not null,
  reserva_id uuid not null references public.reservas(id) on delete cascade,
  primary key (funcion_id, asiento)
);

create index if not exists reservas_usuario_idx on public.reservas(usuario_id);
create index if not exists reservas_funcion_idx on public.reservas(funcion_id);
create index if not exists funciones_obra_idx on public.funciones(obra_id);

create or replace function public.precio_asiento(p_asiento text)
returns numeric
language sql immutable
as $$
  select case
    when p_asiento !~ '^[A-H](1[0-2]|[1-9])$' then null
    when left(p_asiento, 1) in ('A', 'B') then 80
    when left(p_asiento, 1) in ('C', 'D', 'E', 'F') then 60
    else 40
  end::numeric;
$$;

create or replace function public.generar_codigo_reserva()
returns text
language plpgsql volatile
as $$
declare
  alfabeto constant text := 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  v_codigo text;
begin
  loop
    v_codigo := 'TUCB-';
    for i in 1..8 loop
      v_codigo := v_codigo || substr(alfabeto, 1 + floor(random() * length(alfabeto))::int, 1);
    end loop;
    exit when not exists (select 1 from public.reservas r where r.codigo = v_codigo);
  end loop;
  return v_codigo;
end;
$$;

-- Reserva atómica: valida todo en el servidor y devuelve la reserva creada.
create or replace function public.crear_reserva(
  p_funcion_id uuid,
  p_asientos text[],
  p_nombre text
) returns public.reservas
language plpgsql security definer
set search_path = public, pg_temp
as $$
declare
  v_funcion record;
  v_asientos text[];
  v_total numeric := 0;
  v_reserva public.reservas;
  v_email text;
  v_a text;
begin
  if auth.uid() is null then
    raise exception 'Inicia sesión para reservar';
  end if;

  select f.id, f.fecha_hora, o.activo into v_funcion
  from public.funciones f join public.obras o on o.id = f.obra_id
  where f.id = p_funcion_id;

  if v_funcion.id is null then raise exception 'La función no existe'; end if;
  if not v_funcion.activo then raise exception 'La obra ya no está en cartelera'; end if;
  if v_funcion.fecha_hora < now() then raise exception 'Esta función ya se realizó'; end if;

  select array_agg(distinct a order by a) into v_asientos from unnest(p_asientos) as a;
  if v_asientos is null or array_length(v_asientos, 1) = 0 then
    raise exception 'Selecciona al menos una butaca';
  end if;
  if array_length(v_asientos, 1) > 6 then
    raise exception 'Puedes reservar hasta 6 butacas por reserva';
  end if;

  foreach v_a in array v_asientos loop
    if public.precio_asiento(v_a) is null then
      raise exception 'La butaca % no existe', v_a;
    end if;
    v_total := v_total + public.precio_asiento(v_a);
  end loop;

  if coalesce(trim(p_nombre), '') = '' then
    raise exception 'Escribe el nombre de quien asistirá';
  end if;

  select email into v_email from auth.users where id = auth.uid();

  insert into public.reservas (codigo, funcion_id, usuario_id, nombre, email, asientos, total)
  values (public.generar_codigo_reserva(), p_funcion_id, auth.uid(),
          left(trim(p_nombre), 80), coalesce(v_email, ''), v_asientos, v_total)
  returning * into v_reserva;

  begin
    insert into public.reserva_asientos (funcion_id, asiento, reserva_id)
    select p_funcion_id, a, v_reserva.id from unnest(v_asientos) as a;
  exception when unique_violation then
    raise exception 'Una de las butacas elegidas acaba de ser reservada. Actualiza el mapa y elige otra.';
  end;

  return v_reserva;
end;
$$;

create or replace function public.cancelar_reserva(p_codigo text)
returns public.reservas
language plpgsql security definer
set search_path = public, pg_temp
as $$
declare
  v_reserva public.reservas;
begin
  update public.reservas
  set estado = 'cancelada', cancelada_en = now()
  where codigo = p_codigo
    and estado = 'confirmada'
    and (usuario_id = auth.uid() or public.es_admin())
  returning * into v_reserva;

  if v_reserva.id is null then
    raise exception 'No se encontró una reserva activa con ese código';
  end if;

  delete from public.reserva_asientos where reserva_id = v_reserva.id;
  return v_reserva;
end;
$$;

-- El mapa de butacas es público: cualquiera ve qué butacas están ocupadas.
create or replace function public.asientos_ocupados(p_funcion_id uuid)
returns setof text
language sql stable security definer
set search_path = public, pg_temp
as $$
  select asiento from public.reserva_asientos where funcion_id = p_funcion_id;
$$;

-- ---------------------------------------------------------------------
-- 4. RESEÑAS Y TALLERES
-- ---------------------------------------------------------------------
create table if not exists public.resenas (
  id uuid primary key default gen_random_uuid(),
  reserva_id uuid not null unique references public.reservas(id) on delete cascade,
  usuario_id uuid not null references auth.users(id) on delete cascade,
  obra text not null,
  nombre text not null,
  calificacion integer not null check (calificacion between 1 and 5),
  texto text not null check (char_length(texto) between 10 and 300),
  created_at timestamptz not null default now()
);

create table if not exists public.inscripciones (
  id uuid primary key default gen_random_uuid(),
  taller_id text not null,
  taller_nombre text not null default '',
  usuario_id uuid references auth.users(id) on delete set null,
  nombre text not null,
  correo text not null,
  telefono text not null,
  edad integer not null check (edad between 14 and 99),
  experiencia text not null,
  created_at timestamptz not null default now(),
  unique (taller_id, correo)
);

create or replace function public.cupos_talleres()
returns table (taller_id text, inscritos bigint)
language sql stable security definer
set search_path = public, pg_temp
as $$
  select taller_id, count(*) from public.inscripciones group by taller_id;
$$;

-- ---------------------------------------------------------------------
-- 5. VISTA PARA REPORTES (respeta RLS: el admin ve todo, el usuario lo suyo)
-- ---------------------------------------------------------------------
create or replace view public.reservas_detalle
with (security_invoker = on) as
select r.id, r.codigo, r.estado, r.nombre, r.email, r.asientos,
       cardinality(r.asientos) as cantidad, r.total, r.created_at, r.cancelada_en,
       r.usuario_id, f.id as funcion_id, f.fecha_hora, f.sala,
       o.id as obra_id, o.nombre as obra, o.slug as obra_slug, o.genero
from public.reservas r
join public.funciones f on f.id = r.funcion_id
join public.obras o on o.id = f.obra_id;

-- ---------------------------------------------------------------------
-- 6. SEGURIDAD (Row Level Security)
-- ---------------------------------------------------------------------
alter table public.perfiles enable row level security;
alter table public.obras enable row level security;
alter table public.funciones enable row level security;
alter table public.reservas enable row level security;
alter table public.reserva_asientos enable row level security;
alter table public.resenas enable row level security;
alter table public.inscripciones enable row level security;

drop policy if exists "perfil: ver propio o admin" on public.perfiles;
create policy "perfil: ver propio o admin" on public.perfiles
  for select to authenticated using (id = auth.uid() or public.es_admin());
drop policy if exists "perfil: editar propio" on public.perfiles;
create policy "perfil: editar propio" on public.perfiles
  for update to authenticated using (id = auth.uid()) with check (id = auth.uid());

drop policy if exists "obras: lectura publica" on public.obras;
create policy "obras: lectura publica" on public.obras
  for select using (activo or public.es_admin());
drop policy if exists "obras: admin escribe" on public.obras;
create policy "obras: admin escribe" on public.obras
  for all to authenticated using (public.es_admin()) with check (public.es_admin());

drop policy if exists "funciones: lectura publica" on public.funciones;
create policy "funciones: lectura publica" on public.funciones
  for select using (true);
drop policy if exists "funciones: admin escribe" on public.funciones;
create policy "funciones: admin escribe" on public.funciones
  for all to authenticated using (public.es_admin()) with check (public.es_admin());

-- Las reservas solo se crean/cancelan con las funciones crear_reserva / cancelar_reserva.
drop policy if exists "reservas: ver propias o admin" on public.reservas;
create policy "reservas: ver propias o admin" on public.reservas
  for select to authenticated using (usuario_id = auth.uid() or public.es_admin());

drop policy if exists "resenas: lectura publica" on public.resenas;
create policy "resenas: lectura publica" on public.resenas for select using (true);
drop policy if exists "resenas: crear con reserva propia" on public.resenas;
create policy "resenas: crear con reserva propia" on public.resenas
  for insert to authenticated with check (
    usuario_id = auth.uid()
    and exists (select 1 from public.reservas r
                where r.id = reserva_id and r.usuario_id = auth.uid() and r.estado = 'confirmada')
  );
drop policy if exists "resenas: admin borra" on public.resenas;
create policy "resenas: admin borra" on public.resenas
  for delete to authenticated using (public.es_admin());

drop policy if exists "inscripciones: cualquiera se inscribe" on public.inscripciones;
create policy "inscripciones: cualquiera se inscribe" on public.inscripciones
  for insert with check (usuario_id is null or usuario_id = auth.uid());
drop policy if exists "inscripciones: ver propias o admin" on public.inscripciones;
create policy "inscripciones: ver propias o admin" on public.inscripciones
  for select to authenticated using (usuario_id = auth.uid() or public.es_admin());
drop policy if exists "inscripciones: admin borra" on public.inscripciones;
create policy "inscripciones: admin borra" on public.inscripciones
  for delete to authenticated using (public.es_admin());

-- Permisos por rol de Postgres
grant usage on schema public to anon, authenticated;
grant select on public.obras, public.funciones, public.resenas to anon, authenticated;
grant insert, update, delete on public.obras, public.funciones to authenticated;
grant select on public.perfiles to authenticated;
revoke update on public.perfiles from authenticated;
grant update (nombre, telefono) on public.perfiles to authenticated;
revoke all on public.reservas, public.reserva_asientos from anon, authenticated;
grant select on public.reservas to authenticated;
grant select on public.reservas_detalle to authenticated;
grant insert, delete on public.resenas to authenticated;
grant insert on public.inscripciones to anon, authenticated;
grant select, delete on public.inscripciones to authenticated;

revoke execute on function public.crear_reserva(uuid, text[], text) from public, anon;
grant execute on function public.crear_reserva(uuid, text[], text) to authenticated;
revoke execute on function public.cancelar_reserva(text) from public, anon;
grant execute on function public.cancelar_reserva(text) to authenticated;
revoke execute on function public.cambiar_rol(uuid, text) from public, anon;
grant execute on function public.cambiar_rol(uuid, text) to authenticated;
grant execute on function public.asientos_ocupados(uuid) to anon, authenticated;
grant execute on function public.cupos_talleres() to anon, authenticated;
grant execute on function public.es_admin() to anon, authenticated;

-- ---------------------------------------------------------------------
-- 7. STORAGE: bucket público "media" (pósters, banners y videos)
-- ---------------------------------------------------------------------
insert into storage.buckets (id, name, public)
values ('media', 'media', true)
on conflict (id) do update set public = true;

drop policy if exists "media: lectura publica" on storage.objects;
create policy "media: lectura publica" on storage.objects
  for select using (bucket_id = 'media');
drop policy if exists "media: admin sube" on storage.objects;
create policy "media: admin sube" on storage.objects
  for insert to authenticated with check (bucket_id = 'media' and public.es_admin());
drop policy if exists "media: admin actualiza" on storage.objects;
create policy "media: admin actualiza" on storage.objects
  for update to authenticated using (bucket_id = 'media' and public.es_admin());
drop policy if exists "media: admin borra" on storage.objects;
create policy "media: admin borra" on storage.objects
  for delete to authenticated using (bucket_id = 'media' and public.es_admin());

-- ---------------------------------------------------------------------
-- 8. DATOS INICIALES (cartelera de ejemplo)
--    Las imágenes y videos están en /public/media de la app.
-- ---------------------------------------------------------------------
insert into public.obras (slug, nombre, genero, autor, duracion_min, clasificacion, destacada, poster_url, banner_url, trailer_url, sinopsis) values
  ('hamlet', 'Hamlet', 'tragedia', 'William Shakespeare', 120, 'Mayores de 12', true,
   '/media/hamlet-poster.jpg', '/media/hamlet-banner.jpg', '/media/hamlet.mp4',
   'El príncipe de Dinamarca descubre que su padre fue asesinado por su propio tío. Entre la duda, la fingida locura y la venganza, Hamlet enfrenta la pregunta más antigua del teatro: actuar o no actuar.'),
  ('la-casa-de-bernarda-alba', 'La casa de Bernarda Alba', 'tragedia', 'Federico García Lorca', 95, 'Mayores de 12', true,
   '/media/la-casa-de-bernarda-alba-poster.jpg', '/media/la-casa-de-bernarda-alba-banner.jpg', '/media/la-casa-de-bernarda-alba.mp4',
   'Tras la muerte de su marido, Bernarda impone ocho años de luto riguroso a sus cinco hijas. El encierro, las apariencias y el deseo de libertad chocan hasta desencadenar un desenlace inevitable.'),
  ('casa-de-munecas', 'Casa de muñecas', 'drama', 'Henrik Ibsen', 100, 'Mayores de 14', false,
   '/media/casa-de-munecas-poster.jpg', '/media/casa-de-munecas-banner.jpg', '/media/casa-de-munecas.mp4',
   'Nora vive como la esposa ideal hasta que un secreto del pasado sale a la luz. Su decisión final desafió las normas de su época y sigue generando debate hoy.'),
  ('el-avaro', 'El avaro', 'comedia', 'Molière', 90, 'Todo público', true,
   '/media/el-avaro-poster.jpg', '/media/el-avaro-banner.jpg', '/media/el-avaro.mp4',
   'Harpagón ama su dinero por encima de todo, incluso de sus hijos. Sus intentos de casarlos por conveniencia desatan enredos, disfraces y una carcajada tras otra.'),
  ('bodas-de-sangre', 'Bodas de sangre', 'tragedia', 'Federico García Lorca', 105, 'Mayores de 14', false,
   '/media/bodas-de-sangre-poster.jpg', '/media/bodas-de-sangre-banner.jpg', '/media/bodas-de-sangre.mp4',
   'Una boda en el campo andaluz se convierte en tragedia cuando la novia huye con Leonardo, su antiguo amor. La luna y la muerte acechan a los amantes en el bosque.'),
  ('el-enfermo-imaginario', 'El enfermo imaginario', 'comedia', 'Molière', 85, 'Todo público', false,
   '/media/el-enfermo-imaginario-poster.jpg', '/media/el-enfermo-imaginario-banner.jpg', '/media/el-enfermo-imaginario.mp4',
   'Argán está convencido de que padece todas las enfermedades del mundo y quiere casar a su hija con un médico. Su criada Toñita urde un plan para desenmascarar a los farsantes.'),
  ('la-vida-es-sueno', 'La vida es sueño', 'drama', 'Pedro Calderón de la Barca', 110, 'Mayores de 12', false,
   '/media/la-vida-es-sueno-poster.jpg', '/media/la-vida-es-sueno-banner.jpg', '/media/la-vida-es-sueno.mp4',
   'Segismundo, encerrado desde niño en una torre por una profecía, es llevado al palacio para probar su destino. ¿Es la vida real o solo un sueño?')
on conflict (slug) do nothing;

-- Funciones de los próximos fines de semana (hora de La Paz), dos obras por
-- semana en horarios distintos. Solo se agregan si la obra no tiene funciones futuras.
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
  -- dos obras por fin de semana, en horarios que no se cruzan
  select * from (values (0, time '19:30', 0), (1, time '19:30', 0), (2, time '18:00', 0),
                        (-1, time '20:00', 1), (1, time '16:00', 1), (2, time '20:30', 1)) as h(dia, hora, turno)
  where h.turno = o.semana::int % 2
) as d
where not exists (select 1 from public.funciones f where f.obra_id = o.id and f.fecha_hora > now())
on conflict (obra_id, fecha_hora) do nothing;

-- ---------------------------------------------------------------------
-- 9. ¿CÓMO ME HAGO ADMINISTRADOR?
--    Regístrate en la app con tu Gmail, confirma el correo y luego ejecuta
--    (cambiando el correo):
--
--    update public.perfiles set rol = 'admin' where email = 'tu-correo@gmail.com';
-- ---------------------------------------------------------------------
