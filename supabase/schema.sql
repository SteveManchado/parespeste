-- ParesPeste · esquema de cuentas para Supabase
-- Pégalo en Supabase → SQL Editor → New query → Run. Se puede ejecutar varias veces.

-- Perfil de cada jugador (nivel, pelusas, cosméticos equipados, estadísticas…)
create table if not exists public.profiles (
  id uuid primary key references auth.users on delete cascade,
  username text check (char_length(username) between 1 and 16),
  data jsonb not null default '{}'::jsonb,
  updated_at timestamptz not null default now()
);

alter table public.profiles enable row level security;

drop policy if exists "perfil: ver el mío" on public.profiles;
create policy "perfil: ver el mío" on public.profiles
  for select using (auth.uid() = id);

drop policy if exists "perfil: crear el mío" on public.profiles;
create policy "perfil: crear el mío" on public.profiles
  for insert with check (auth.uid() = id);

drop policy if exists "perfil: editar el mío" on public.profiles;
create policy "perfil: editar el mío" on public.profiles
  for update using (auth.uid() = id) with check (auth.uid() = id);

-- Compras premium. Solo el servidor de pagos (clave service_role, en el webhook)
-- puede insertar filas: los jugadores solo pueden leer las suyas.
create table if not exists public.purchases (
  id bigint generated always as identity primary key,
  user_id uuid not null references auth.users on delete cascade,
  bundle text not null,
  provider text,
  provider_ref text unique,
  amount_cents integer,
  currency text,
  created_at timestamptz not null default now()
);

alter table public.purchases enable row level security;

drop policy if exists "compras: ver las mías" on public.purchases;
create policy "compras: ver las mías" on public.purchases
  for select using (auth.uid() = user_id);

create index if not exists purchases_user_idx on public.purchases (user_id);

-- Pase de admin: desbloquea TODOS los cosméticos (pelusas, nivel y premium) solo en tu cuenta.
-- No se vende (no está en la tienda ni en /api/checkout) y los jugadores no pueden crear filas aquí.
-- Para dártelo, cambia el correo y ejecútalo una vez en el SQL Editor:
--   insert into public.purchases (user_id, bundle, provider)
--   select id, 'admin-todo', 'manual' from auth.users where email = 'TU_CORREO_AQUI';
-- Para quitarlo:
--   delete from public.purchases where bundle = 'admin-todo' and provider = 'manual';

-- Ranking público (portada). Los perfiles siguen siendo privados: esta función solo
-- devuelve nombre, ícono, marco, XP y estadísticas de juego de quienes jugaron al menos una partida.
-- «uid» solo sale si esa persona activó «Perfil abierto» (data.open = true): así su ficha se
-- puede abrir desde el ranking. De los demás nunca sale su id.
-- (se borra antes de crearla porque cambió lo que devuelve: ahora incluye «uid»)
drop function if exists public.ranking(integer);
create function public.ranking(lim integer default 500)
returns table (
  uid uuid,
  username text,
  avatar text,
  frame text,
  fondo text,
  titulo text,
  xp integer,
  games integer,
  pairs integer,
  firsts integer,
  pestes integer,
  me boolean
)
language sql
stable
security definer
set search_path = public
as $$
  select
    case when p.data->>'open' = 'true' or p.id = auth.uid() then p.id end as uid,
    coalesce(nullif(p.username, ''), p.data->>'name', 'Jugador') as username,
    p.data->'equipped'->>'avatar' as avatar,
    p.data->'equipped'->>'frame' as frame,
    p.data->'equipped'->>'fondo' as fondo,
    p.data->'equipped'->>'titulo' as titulo,
    coalesce((p.data->>'xp')::int, 0) as xp,
    coalesce((p.data->'stats'->>'games')::int, 0) as games,
    coalesce((p.data->'stats'->>'pairs')::int, 0) as pairs,
    coalesce((p.data->'stats'->>'firsts')::int, 0) as firsts,
    coalesce((p.data->'stats'->>'pestes')::int, 0) as pestes,
    p.id = auth.uid() as me
  from public.profiles p
  where coalesce((p.data->'stats'->>'games')::int, 0) > 0
  order by games desc, pairs desc
  limit least(greatest(lim, 1), 1000);
$$;

revoke all on function public.ranking(integer) from public;
grant execute on function public.ranking(integer) to anon, authenticated;

-- Cuántas personas tienen cuenta (portada). Solo devuelve el número: nada de quiénes son.
create or replace function public.player_count()
returns bigint
language sql stable security definer set search_path = public
as $$
  select count(*) from auth.users;
$$;

revoke all on function public.player_count() from public;
grant execute on function public.player_count() to anon, authenticated;

-- =====================================================================
-- Amigos
-- Una fila por pareja: «a» envió la solicitud a «b». accepted = true cuando «b» la acepta.
-- Los jugadores solo pueden LEER sus filas; crear, aceptar y borrar pasa por las funciones
-- de abajo, que comprueban quién es quién. Los perfiles siguen privados: las funciones solo
-- devuelven nombre, etiqueta, ícono, marco y XP.
-- Los mensajes entre amigos NO se guardan aquí ni en ningún sitio: viajan en vivo por el
-- servidor de salas y desaparecen al cerrar la página.
-- =====================================================================
create table if not exists public.friendships (
  a uuid not null references auth.users on delete cascade,
  b uuid not null references auth.users on delete cascade,
  accepted boolean not null default false,
  created_at timestamptz not null default now(),
  primary key (a, b),
  check (a <> b)
);
create index if not exists friendships_b_idx on public.friendships (b);

alter table public.friendships enable row level security;

drop policy if exists "amigos: ver las mías" on public.friendships;
create policy "amigos: ver las mías" on public.friendships
  for select using (auth.uid() = a or auth.uid() = b);

-- Etiqueta corta para distinguir nombres repetidos: «Ana#3F9A».
create or replace function public.friend_tag(uid uuid)
returns text language sql immutable as $$
  select upper(substr(replace(uid::text, '-', ''), 1, 4));
$$;

-- Mis amigos y solicitudes. state: 'friend' | 'incoming' (me la enviaron) | 'outgoing' (la envié).
-- (se borra antes de crearla porque cambió lo que devuelve: ahora incluye fondo y título)
drop function if exists public.friends();
create function public.friends()
returns table (id uuid, username text, tag text, avatar text, frame text, fondo text, titulo text, xp integer, state text, since timestamptz)
language sql stable security definer set search_path = public
as $$
  select
    o.id,
    coalesce(nullif(p.username, ''), p.data->>'name', 'Jugador'),
    public.friend_tag(o.id),
    p.data->'equipped'->>'avatar',
    p.data->'equipped'->>'frame',
    p.data->'equipped'->>'fondo',
    p.data->'equipped'->>'titulo',
    coalesce((p.data->>'xp')::int, 0),
    case when f.accepted then 'friend' when f.a = auth.uid() then 'outgoing' else 'incoming' end,
    f.created_at
  from public.friendships f
  cross join lateral (select case when f.a = auth.uid() then f.b else f.a end as id) o
  left join public.profiles p on p.id = o.id
  where auth.uid() is not null and (f.a = auth.uid() or f.b = auth.uid())
  order by f.created_at desc;
$$;

-- Buscar jugadores por nombre («Ana» o «Ana#3F9A»). Máximo 10 resultados, nunca yo mismo.
drop function if exists public.find_players(text);
create function public.find_players(q text)
returns table (id uuid, username text, tag text, avatar text, frame text, fondo text, titulo text, xp integer, state text)
language plpgsql stable security definer set search_path = public
as $$
declare
  me uuid := auth.uid();
  name_part text := trim(split_part(coalesce(q, ''), '#', 1));
  tag_part text := upper(trim(split_part(coalesce(q, ''), '#', 2)));
begin
  if me is null or char_length(name_part) < 2 then return; end if;
  name_part := replace(replace(replace(name_part, '\', '\\'), '%', '\%'), '_', '\_');
  return query
    select
      p.id,
      coalesce(nullif(p.username, ''), p.data->>'name', 'Jugador'),
      public.friend_tag(p.id),
      p.data->'equipped'->>'avatar',
      p.data->'equipped'->>'frame',
      p.data->'equipped'->>'fondo',
      p.data->'equipped'->>'titulo',
      coalesce((p.data->>'xp')::int, 0),
      (select case when f.accepted then 'friend' when f.a = me then 'outgoing' else 'incoming' end
         from public.friendships f
        where (f.a = me and f.b = p.id) or (f.a = p.id and f.b = me))
    from public.profiles p
    where p.id <> me
      and coalesce(nullif(p.username, ''), p.data->>'name', '') ilike name_part || '%'
      and (tag_part = '' or public.friend_tag(p.id) like tag_part || '%')
    order by char_length(coalesce(p.username, '')), p.username
    limit 10;
end;
$$;

-- Enviar solicitud (si esa persona ya me la había enviado, se acepta). Devuelve el estado nuevo.
create or replace function public.friend_request(target uuid)
returns text language plpgsql security definer set search_path = public
as $$
declare
  me uuid := auth.uid();
begin
  if me is null or target is null or target = me then return 'error'; end if;
  if not exists (select 1 from public.profiles where id = target) then return 'error'; end if;
  if exists (select 1 from public.friendships where a = target and b = me) then
    update public.friendships set accepted = true where a = target and b = me;
    return 'friend';
  end if;
  if exists (select 1 from public.friendships where a = me and b = target) then
    return (select case when accepted then 'friend' else 'outgoing' end from public.friendships where a = me and b = target);
  end if;
  -- límites contra el spam: 30 solicitudes pendientes enviadas y 300 relaciones en total
  if (select count(*) from public.friendships where a = me and not accepted) >= 30 then return 'limit'; end if;
  if (select count(*) from public.friendships where a = me or b = me) >= 300 then return 'limit'; end if;
  insert into public.friendships (a, b) values (me, target);
  return 'outgoing';
end;
$$;

-- Aceptar una solicitud que me enviaron.
create or replace function public.friend_accept(other uuid)
returns boolean language sql security definer set search_path = public
as $$
  with u as (
    update public.friendships set accepted = true
     where a = other and b = auth.uid() and auth.uid() is not null
    returning 1
  )
  select exists (select 1 from u);
$$;

-- Rechazar, cancelar o eliminar a un amigo (cualquiera de los dos puede).
create or replace function public.friend_remove(other uuid)
returns boolean language sql security definer set search_path = public
as $$
  with d as (
    delete from public.friendships
     where auth.uid() is not null
       and ((a = auth.uid() and b = other) or (a = other and b = auth.uid()))
    returning 1
  )
  select exists (select 1 from d);
$$;

revoke all on function public.friends() from public;
revoke all on function public.find_players(text) from public;
revoke all on function public.friend_request(uuid) from public;
revoke all on function public.friend_accept(uuid) from public;
revoke all on function public.friend_remove(uuid) from public;
grant execute on function public.friends() to authenticated;
grant execute on function public.find_players(text) to authenticated;
grant execute on function public.friend_request(uuid) to authenticated;
grant execute on function public.friend_accept(uuid) to authenticated;
grant execute on function public.friend_remove(uuid) to authenticated;

-- =====================================================================
-- Perfil público: lo que ven los demás al tocar tu nombre en la mesa, en la sala o en tus amigos.
-- Solo devuelve nombre, etiqueta, nivel, cosméticos equipados, estadísticas de juego,
-- tu «sobre mí» (máx. 140 letras), tu calcetín favorito y tu logro favorito. Nunca el correo ni las compras.
-- state: null | 'friend' | 'incoming' | 'outgoing' (tu relación con esa persona).
-- =====================================================================
-- (se borra antes de crearla porque cambió lo que devuelve: ahora incluye «fondo», «mesa» y «fav_goal»)
drop function if exists public.public_profile(uuid);
create function public.public_profile(uid uuid)
returns table (
  id uuid, username text, tag text, avatar text, frame text, back text, peste text, fondo text, mesa text,
  titulo text, efecto text,
  xp integer, games integer, pairs integer, firsts integer, pestes integer,
  bio text, fav text, fav_special boolean, fav_goal text, history jsonb, since timestamptz, state text, me boolean
)
language sql stable security definer set search_path = public
as $$
  select
    p.id,
    coalesce(nullif(p.username, ''), p.data->>'name', 'Jugador'),
    public.friend_tag(p.id),
    p.data->'equipped'->>'avatar',
    p.data->'equipped'->>'frame',
    p.data->'equipped'->>'back',
    p.data->'equipped'->>'peste',
    p.data->'equipped'->>'fondo',
    p.data->'equipped'->>'table',
    p.data->'equipped'->>'titulo',
    p.data->'equipped'->>'efecto',
    coalesce((p.data->>'xp')::int, 0),
    coalesce((p.data->'stats'->>'games')::int, 0),
    coalesce((p.data->'stats'->>'pairs')::int, 0),
    coalesce((p.data->'stats'->>'firsts')::int, 0),
    coalesce((p.data->'stats'->>'pestes')::int, 0),
    nullif(left(trim(regexp_replace(coalesce(p.data->>'bio', ''), '[[:cntrl:]]+', ' ', 'g')), 140), ''),
    left(p.data->>'fav', 24),
    coalesce(p.data->'specials' ? (p.data->>'fav'), false),
    -- logro favorito: solo si ese reto ya lo cobró
    case when coalesce(p.data->'claimed', '[]'::jsonb) ? (p.data->>'favGoal') then left(p.data->>'favGoal', 32) end,
    -- historial de partidas: solo si lo hizo público (o es tu propia ficha)
    case when coalesce((p.data->>'historyPublic')::boolean, false) or p.id = auth.uid() then p.data->'history' end,
    (select u.created_at from auth.users u where u.id = p.id),
    (select case when f.accepted then 'friend' when f.a = auth.uid() then 'outgoing' else 'incoming' end
       from public.friendships f
      where (f.a = auth.uid() and f.b = p.id) or (f.a = p.id and f.b = auth.uid())),
    coalesce(p.id = auth.uid(), false)
  from public.profiles p
  where p.id = uid;
$$;

revoke all on function public.public_profile(uuid) from public;
-- también los invitados (anon) ven la ficha: es lo mismo que ve cualquiera con cuenta; sin sesión
-- no hay amistad (state queda vacío) ni «soy yo»
grant execute on function public.public_profile(uuid) to anon, authenticated;

-- Reportes de fallos. Los jugadores solo pueden ENVIAR (con la función report_bug):
-- no hay ninguna política de lectura, así que nadie los ve desde la app. Se leen en
-- Supabase → Table Editor → bug_reports (o con SQL). Cada reporte tiene dos filas con
-- el mismo report_id: 'client' (lo que veía el jugador) y 'server' (la partida entera).
create table if not exists public.bug_reports (
  id bigint generated always as identity primary key,
  created_at timestamptz not null default now(),
  report_id uuid not null,
  source text not null check (source in ('client', 'server')),
  user_id uuid default auth.uid(),
  room text,
  message text,
  data jsonb not null default '{}'::jsonb
);
create index if not exists bug_reports_report_id on public.bug_reports (report_id);
create index if not exists bug_reports_created_at on public.bug_reports (created_at desc);

alter table public.bug_reports enable row level security;
revoke all on public.bug_reports from anon, authenticated;

create or replace function public.report_bug(rid uuid, src text, room_code text, msg text, payload jsonb)
returns boolean
language plpgsql security definer set search_path = public
as $$
begin
  if src not in ('client', 'server') then return false; end if;
  if octet_length(coalesce(payload, '{}'::jsonb)::text) > 300000 then return false; end if;
  -- freno contra abusos: pocos reportes por persona y un tope global para invitados
  if auth.uid() is not null and (select count(*) from public.bug_reports
      where user_id = auth.uid() and created_at > now() - interval '10 minutes') >= 10 then
    return false;
  end if;
  if auth.uid() is null and (select count(*) from public.bug_reports
      where user_id is null and created_at > now() - interval '10 minutes') >= 200 then
    return false;
  end if;
  insert into public.bug_reports (report_id, source, user_id, room, message, data)
  values (rid, src, auth.uid(), left(room_code, 12), left(msg, 2000), coalesce(payload, '{}'::jsonb));
  return true;
end;
$$;

revoke all on function public.report_bug(uuid, text, text, text, jsonb) from public;
grant execute on function public.report_bug(uuid, text, text, text, jsonb) to anon, authenticated;

-- =====================================================================
-- Ideas de la comunidad (/ideas). Cualquiera las lee; con cuenta se proponen y se apoyan (un voto
-- por persona y por idea). Proponer, votar y borrar pasa por funciones que ponen límites: nadie
-- escribe directo en las tablas.
-- Lo lleva el equipo a mano en Supabase → Table Editor → ideas:
--   status: nueva · pensando · planeada · hecha · descartada
--   note:   respuesta del equipo (sale debajo de la idea)
--   credit: a quién agradecer si la idea llegó por otro lado (sin cuenta)
--   hidden: true para ocultar una idea fuera de lugar
-- =====================================================================
create table if not exists public.ideas (
  id bigint generated always as identity primary key,
  created_at timestamptz not null default now(),
  author uuid references auth.users on delete set null,
  title text not null check (char_length(title) between 4 and 80),
  body text not null default '' check (char_length(body) <= 600),
  kind text not null default 'idea' check (kind in ('idea', 'mejora', 'modo', 'arte', 'otro')),
  status text not null default 'nueva' check (status in ('nueva', 'pensando', 'planeada', 'hecha', 'descartada')),
  note text,
  credit text,
  hidden boolean not null default false
);
create index if not exists ideas_created_at on public.ideas (created_at desc);
create index if not exists ideas_author on public.ideas (author);

create table if not exists public.idea_votes (
  idea_id bigint not null references public.ideas on delete cascade,
  user_id uuid not null references auth.users on delete cascade,
  created_at timestamptz not null default now(),
  primary key (idea_id, user_id)
);
create index if not exists idea_votes_user on public.idea_votes (user_id);

alter table public.ideas enable row level security;
alter table public.idea_votes enable row level security;
revoke all on public.ideas from anon, authenticated;
revoke all on public.idea_votes from anon, authenticated;

-- La lista: cada idea con sus votos, si ya la apoyaste y quién la propuso (nombre, ícono y marco;
-- el id de quien la propuso solo sale si tiene el «Perfil abierto», como en el ranking).
drop function if exists public.ideas_list();
create function public.ideas_list()
returns table (
  id bigint, created_at timestamptz, title text, body text, kind text, status text, note text,
  votes integer, voted boolean, mine boolean,
  author_uid uuid, author_name text, author_avatar text, author_frame text
)
language sql stable security definer set search_path = public
as $$
  select
    i.id, i.created_at, i.title, i.body, i.kind, i.status, i.note,
    (select count(*)::int from public.idea_votes v where v.idea_id = i.id),
    exists (select 1 from public.idea_votes v where v.idea_id = i.id and v.user_id = auth.uid()),
    coalesce(i.author = auth.uid(), false),
    case when p.data->>'open' = 'true' or p.id = auth.uid() then p.id end,
    case when i.author is not null then coalesce(nullif(p.username, ''), p.data->>'name', i.credit, 'Jugador') else i.credit end,
    p.data->'equipped'->>'avatar',
    p.data->'equipped'->>'frame'
  from public.ideas i
  left join public.profiles p on p.id = i.author
  where not i.hidden
  order by i.created_at desc
  limit 500;
$$;

-- Proponer una idea (máx. 3 al día por persona). Quien la propone ya la apoya.
create or replace function public.idea_post(t text, b text, k text)
returns bigint
language plpgsql security definer set search_path = public
as $$
declare
  nid bigint;
  tt text := trim(regexp_replace(coalesce(t, ''), '[[:cntrl:]]+', ' ', 'g'));
  -- el texto puede tener saltos de línea; el resto de caracteres de control, fuera
  bb text := trim(regexp_replace(coalesce(b, ''), '[\x01-\x09\x0B-\x1F\x7F]+', ' ', 'g'));
begin
  if auth.uid() is null then raise exception 'Necesitas una cuenta para proponer ideas'; end if;
  if char_length(tt) < 4 then raise exception 'Ponle un título un poco más largo'; end if;
  if (select count(*) from public.ideas where author = auth.uid() and created_at > now() - interval '1 day') >= 3 then
    raise exception 'Ya propusiste 3 ideas hoy: vuelve mañana';
  end if;
  insert into public.ideas (author, title, body, kind)
  values (auth.uid(), left(tt, 80), left(bb, 600), case when k in ('idea', 'mejora', 'modo', 'arte', 'otro') then k else 'idea' end)
  returning id into nid;
  insert into public.idea_votes (idea_id, user_id) values (nid, auth.uid());
  return nid;
end;
$$;

-- Apoyar (up = true) o quitar el apoyo. Devuelve cuántos votos tiene ahora.
create or replace function public.idea_vote(iid bigint, up boolean)
returns integer
language plpgsql security definer set search_path = public
as $$
begin
  if auth.uid() is null then raise exception 'Necesitas una cuenta para votar'; end if;
  if not exists (select 1 from public.ideas where id = iid and not hidden and status <> 'descartada') then
    raise exception 'Esa idea ya no se puede votar';
  end if;
  if up then
    insert into public.idea_votes (idea_id, user_id) values (iid, auth.uid()) on conflict do nothing;
  else
    delete from public.idea_votes where idea_id = iid and user_id = auth.uid();
  end if;
  return (select count(*)::int from public.idea_votes where idea_id = iid);
end;
$$;

-- Borrar tu propia idea, mientras el equipo todavía no la haya tocado (estado «nueva»).
create or replace function public.idea_delete(iid bigint)
returns boolean
language plpgsql security definer set search_path = public
as $$
begin
  delete from public.ideas where id = iid and author = auth.uid() and status = 'nueva';
  return found;
end;
$$;

revoke all on function public.ideas_list() from public;
revoke all on function public.idea_post(text, text, text) from public;
revoke all on function public.idea_vote(bigint, boolean) from public;
revoke all on function public.idea_delete(bigint) from public;
grant execute on function public.ideas_list() to anon, authenticated;
grant execute on function public.idea_post(text, text, text) to authenticated;
grant execute on function public.idea_vote(bigint, boolean) to authenticated;
grant execute on function public.idea_delete(bigint) to authenticated;

-- La primera idea, que llegó antes de que existiera el buzón: guardar tus propias formas de ordenar
insert into public.ideas (title, body, kind, status, credit, note)
select
  'Guardar mis formas de ordenar los calcetines',
  'Cuando diseño una forma que me gusta en «Libre», que quede guardada para usarla en otras partidas, con los calcetines que tenga',
  'mejora', 'hecha', 'Un jugador',
  '¡Ya está! En «Libre» toca «Guardar forma»: aparece junto a las demás formas y se adapta a los calcetines que tengas'
where not exists (select 1 from public.ideas where title = 'Guardar mis formas de ordenar los calcetines');

-- La propuso Tarchokzr: queda como autor (con su voto) si su cuenta existe en este proyecto
update public.ideas set author = u.id, credit = 'Tarchokzr'
from auth.users u
where u.id = 'c5423d05-7c58-493c-a6d1-6efe74c6e112'
  and ideas.title = 'Guardar mis formas de ordenar los calcetines'
  and ideas.author is null;
insert into public.idea_votes (idea_id, user_id)
select i.id, i.author from public.ideas i
where i.title = 'Guardar mis formas de ordenar los calcetines' and i.author is not null
on conflict do nothing;

-- El Duende del modo arcade lo propuso Galakrond: la idea queda hecha y a su nombre (con su voto) si su cuenta existe
insert into public.ideas (title, body, kind, status, credit, note)
select
  'Un suavizante Duende que esconde calcetines',
  'Un suavizante que te deja elegir un calcetín de tu mano y dárselo a alguien al azar o meterlo en la lavadora, como los duendes que esconden las medias',
  'idea', 'hecha', 'Galakrond',
  '¡Ya está en el modo arcade! Eliges uno de tus calcetines (también La Peste) y el duende lo esconde en el cesto de alguien al azar o en la lavadora'
where not exists (select 1 from public.ideas where title = 'Un suavizante Duende que esconde calcetines');
update public.ideas set author = u.id, credit = 'Galakrond'
from auth.users u
where u.id = '18ad894d-d133-4d84-b678-5a957934a8f0'
  and ideas.title = 'Un suavizante Duende que esconde calcetines'
  and ideas.author is null;
insert into public.idea_votes (idea_id, user_id)
select i.id, i.author from public.ideas i
where i.title = 'Un suavizante Duende que esconde calcetines' and i.author is not null
on conflict do nothing;

-- El Centrifugado del modo arcade lo propuso Slimetroll90: la idea queda hecha y a su nombre (con su voto) si su cuenta existe
insert into public.ideas (title, body, kind, status, credit, note)
select
  'Un suavizante Centrifugado que revuelve todos los calcetines',
  'Un suavizante que toma los calcetines de todos, los revuelve y los reparte de nuevo',
  'idea', 'hecha', 'Slimetroll90',
  '¡Ya está en el modo arcade! Todos los calcetines entran a la lavadora, gira y a cada uno le vuelven tantos como tenía; los pares se guardan solos'
where not exists (select 1 from public.ideas where title = 'Un suavizante Centrifugado que revuelve todos los calcetines');
update public.ideas set author = u.id, credit = 'Slimetroll90'
from auth.users u
where u.id = '6f45948b-be80-4a02-a71a-f93800e1b063'
  and ideas.title = 'Un suavizante Centrifugado que revuelve todos los calcetines'
  and ideas.author is null;
insert into public.idea_votes (idea_id, user_id)
select i.id, i.author from public.ideas i
where i.title = 'Un suavizante Centrifugado que revuelve todos los calcetines' and i.author is not null
on conflict do nothing;
