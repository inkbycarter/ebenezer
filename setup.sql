create table if not exists public.entries (
  user_id uuid not null references auth.users on delete cascade,
  key text not null,
  value jsonb not null,
  t bigint not null,
  primary key (user_id, key)
);
alter table public.entries enable row level security;
drop policy if exists "own rows only" on public.entries;
create policy "own rows only" on public.entries for all to authenticated
  using ((select auth.uid()) = user_id) with check ((select auth.uid()) = user_id);
grant select, insert, update, delete on public.entries to authenticated;


-- Ebenezer v2 migration: retain the existing entries table and its data.
-- Records remain user-scoped. The frontend stores each feature collection as JSONB.
create index if not exists entries_user_key_idx on public.entries(user_id, key);
create index if not exists entries_updated_idx on public.entries(user_id, t desc);
alter table public.entries force row level security;
grant usage on schema public to authenticated;
grant select, insert, update, delete on public.entries to authenticated;

-- Profiles are separate from private journal content.
create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  display_name text,
  timezone text not null default 'Africa/Lagos',
  journey_start date,
  onboarding_completed boolean not null default false,
  preferences jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
alter table public.profiles enable row level security;
alter table public.profiles force row level security;
drop policy if exists profiles_select_own on public.profiles;
drop policy if exists profiles_insert_own on public.profiles;
drop policy if exists profiles_update_own on public.profiles;
drop policy if exists profiles_delete_own on public.profiles;
create policy profiles_select_own on public.profiles for select to authenticated using (id = (select auth.uid()));
create policy profiles_insert_own on public.profiles for insert to authenticated with check (id = (select auth.uid()));
create policy profiles_update_own on public.profiles for update to authenticated using (id = (select auth.uid())) with check (id = (select auth.uid()));
create policy profiles_delete_own on public.profiles for delete to authenticated using (id = (select auth.uid()));
grant select, insert, update, delete on public.profiles to authenticated;

-- Automatically create a profile for newly registered accounts.
create or replace function public.ebenezer_create_profile()
returns trigger language plpgsql security definer set search_path = public
as $$
begin
  insert into public.profiles(id, display_name)
  values (new.id, coalesce(new.raw_user_meta_data->>'display_name',''))
  on conflict (id) do nothing;
  return new;
end;
$$;
drop trigger if exists ebenezer_auth_user_profile on auth.users;
create trigger ebenezer_auth_user_profile after insert on auth.users
for each row execute procedure public.ebenezer_create_profile();

-- Realtime notifications for changes to a user's records (optional but used by v2.3).
do $$
begin
  if not exists (
    select 1 from pg_publication_tables
    where pubname = 'supabase_realtime'
      and schemaname = 'public'
      and tablename = 'entries'
  ) then
    alter publication supabase_realtime add table public.entries;
  end if;
end $$;
