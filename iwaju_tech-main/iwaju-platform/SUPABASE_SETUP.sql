-- IWAJU Platform - Supabase setup propre pour nouveau projet
-- A executer dans Supabase > SQL Editor.
-- Cette version evite les DROP pour limiter les alertes "requete destructive".

-- 1. Table utilisee par Keyboard Master
create table if not exists public.sessions (
  id uuid primary key default gen_random_uuid(),
  room_code text not null unique,
  game_state jsonb not null default '{}'::jsonb,
  last_keypress text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- Si une ancienne version de la table existe deja, on ajoute les colonnes manquantes.
alter table public.sessions
add column if not exists game_state jsonb not null default '{}'::jsonb;

alter table public.sessions
add column if not exists last_keypress text;

alter table public.sessions
add column if not exists created_at timestamptz not null default now();

alter table public.sessions
add column if not exists updated_at timestamptz not null default now();

-- 2. Trigger updated_at
create or replace function public.set_updated_at()
returns trigger
language plpgsql
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

do $$
begin
  if not exists (
    select 1
    from pg_trigger
    where tgname = 'sessions_set_updated_at'
  ) then
    create trigger sessions_set_updated_at
    before update on public.sessions
    for each row
    execute function public.set_updated_at();
  end if;
end;
$$;

-- 3. Index utiles
create index if not exists sessions_room_code_idx
on public.sessions (room_code);

create index if not exists sessions_created_at_idx
on public.sessions (created_at desc);

-- 4. Activer Row Level Security
alter table public.sessions enable row level security;

-- 5. Policies publiques necessaires au challenge
do $$
begin
  if not exists (
    select 1 from pg_policies
    where schemaname = 'public'
      and tablename = 'sessions'
      and policyname = 'sessions_select_anon'
  ) then
    create policy "sessions_select_anon"
    on public.sessions
    for select
    to anon
    using (true);
  end if;

  if not exists (
    select 1 from pg_policies
    where schemaname = 'public'
      and tablename = 'sessions'
      and policyname = 'sessions_insert_anon'
  ) then
    create policy "sessions_insert_anon"
    on public.sessions
    for insert
    to anon
    with check (true);
  end if;

  if not exists (
    select 1 from pg_policies
    where schemaname = 'public'
      and tablename = 'sessions'
      and policyname = 'sessions_update_anon'
  ) then
    create policy "sessions_update_anon"
    on public.sessions
    for update
    to anon
    using (true)
    with check (true);
  end if;
end;
$$;

-- 6. Activer Realtime Postgres Changes sur sessions
do $$
begin
  if not exists (
    select 1
    from pg_publication_tables
    where pubname = 'supabase_realtime'
      and schemaname = 'public'
      and tablename = 'sessions'
  ) then
    alter publication supabase_realtime add table public.sessions;
  end if;
end;
$$;

-- 7. Test rapide optionnel
insert into public.sessions (room_code, game_state)
values ('TEST', '{"status":"ready","wpm":0}'::jsonb)
on conflict (room_code) do update
set game_state = excluded.game_state;
