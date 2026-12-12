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
