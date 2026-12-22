create table public.entries (
  user_id uuid not null references auth.users on delete cascade,
  key text not null,
  value jsonb not null,
  t bigint not null,
  primary key (user_id, key)
);
alter table public.entries enable row level security;
create policy "own rows only" on public.entries for all to authenticated
  using ((select auth.uid()) = user_id) with check ((select auth.uid()) = user_id);
grant select, insert, update, delete on public.entries to authenticated;
